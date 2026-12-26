from __future__ import annotations

from typing import Any

import networkx as nx

from app.remediation import generate_remediation

PRIV_ESC_ACTIONS = {
    "iam:PassRole",
    "iam:PutRolePolicy",
    "iam:CreatePolicyVersion",
    "iam:AttachRolePolicy",
}
ADMIN_NODE = "ADMIN_PRIVILEGES"


def _as_list(val: Any) -> list[str]:
    if isinstance(val, str):
        return [val]
    if isinstance(val, list):
        return [str(v) for v in val]
    return []


def analyze_iam_attack_paths(snapshot: dict[str, Any]) -> list[dict[str, Any]]:
    graph = nx.DiGraph()
    graph.add_node(ADMIN_NODE, kind="privilege", label="Full AWS Account Admin (*:*)")

    users = snapshot.get("iam_users", [])
    roles = snapshot.get("iam_roles", [])

    role_by_arn = {r["arn"]: r for r in roles}
    role_by_name = {r["name"]: r for r in roles}

    for u in users:
        graph.add_node(u["arn"], kind="user", label=u["name"])

    for r in roles:
        graph.add_node(
            r["arn"],
            kind="admin_role" if r.get("is_admin_target") else "role",
            label=r["name"],
        )

    # Edges from IAM role trust policies (who can assume whom)
    for r in roles:
        trust = r.get("assume_role_policy", {})
        stmts = trust.get("Statement", [])
        if isinstance(stmts, dict):
            stmts = [stmts]
        for stmt in stmts:
            if stmt.get("Effect") != "Allow":
                continue
            principal = stmt.get("Principal", {})
            aws_principals = []
            if isinstance(principal, dict):
                aws_principals = _as_list(principal.get("AWS"))
            for p_arn in aws_principals:
                if p_arn.endswith(":root"):
                    continue
                if p_arn not in graph:
                    graph.add_node(p_arn, kind="principal", label=p_arn.split("/")[-1])
                graph.add_edge(
                    p_arn,
                    r["arn"],
                    permission="sts:AssumeRole (Trust)",
                    detail=f"Trust policy on {r['name']} allows assumption by {p_arn.split('/')[-1]}",
                )

    # Edges from inline policies on users and non-admin-target roles
    def _process_policies(principal_arn: str, principal_name: str, policies: list[dict[str, Any]], is_admin_target: bool):
        for pol in policies:
            pname = pol["name"]
            stmts = pol.get("document", {}).get("Statement", [])
            if isinstance(stmts, dict):
                stmts = [stmts]
            for stmt in stmts:
                if stmt.get("Effect") != "Allow":
                    continue
                actions = _as_list(stmt.get("Action"))
                resources = _as_list(stmt.get("Resource"))

                # Direct wildcard admin grant on a non-admin principal
                if not is_admin_target and any(a in ("*", "*:*") for a in actions) and any(res == "*" for res in resources):
                    graph.add_edge(
                        principal_arn,
                        ADMIN_NODE,
                        permission="*:* (Wildcard Admin)",
                        detail=f"Inline policy '{pname}' on '{principal_name}' grants Allow * on *",
                    )

                # Explicit privilege escalation actions -> admin or target role
                for act in actions:
                    if act in PRIV_ESC_ACTIONS:
                        matched_targets = [res for res in resources if res in role_by_arn]
                        if matched_targets:
                            for target_arn in matched_targets:
                                target_name = role_by_arn[target_arn]["name"]
                                graph.add_edge(
                                    principal_arn,
                                    target_arn,
                                    permission=act,
                                    detail=f"Inline policy '{pname}' grants {act} on {target_name}",
                                )
                                if act in ("iam:PutRolePolicy", "iam:AttachRolePolicy", "iam:CreatePolicyVersion", "iam:PassRole"):
                                    if role_by_arn[target_arn].get("is_admin_target") or "*" in resources:
                                        graph.add_edge(
                                            target_arn,
                                            ADMIN_NODE,
                                            permission="Admin Role Escalation",
                                            detail=f"Control over {target_name} yields full administrative privileges",
                                        )
                        elif "*" in resources:
                            graph.add_edge(
                                principal_arn,
                                ADMIN_NODE,
                                permission=act,
                                detail=f"Inline policy '{pname}' grants {act} on Resource '*'",
                            )
                    elif act == "sts:AssumeRole":
                        for res in resources:
                            if res in role_by_arn:
                                graph.add_edge(
                                    principal_arn,
                                    res,
                                    permission="sts:AssumeRole",
                                    detail=f"Inline policy '{pname}' allows assuming {role_by_arn[res]['name']}",
                                )

    for u in users:
        _process_policies(u["arn"], u["name"], u.get("inline_policies", []), is_admin_target=False)

    for r in roles:
        _process_policies(
            r["arn"],
            r["name"],
            r.get("inline_policies", []),
            is_admin_target=bool(r.get("is_admin_target", False)),
        )
        # If an admin role already has an incoming edge from a non-root principal, link it to ADMIN_NODE
        if r.get("is_admin_target") and graph.in_degree(r["arn"]) > 0:
            graph.add_edge(
                r["arn"],
                ADMIN_NODE,
                permission="breakglass-admin (*:*)",
                detail=f"{r['name']} holds full administrative permissions",
            )

    attack_paths: list[dict[str, Any]] = []
    seen_chains: set[tuple[str, ...]] = set()

    for u in users:
        src = u["arn"]
        if src not in graph or not nx.has_path(graph, src, ADMIN_NODE):
            continue
        for path in nx.all_simple_paths(graph, source=src, target=ADMIN_NODE, cutoff=5):
            chain_key = tuple(path)
            if chain_key in seen_chains:
                continue
            seen_chains.add(chain_key)

            steps: list[dict[str, str]] = []
            edges: list[dict[str, Any]] = []
            nodes: list[dict[str, Any]] = []
            for idx, node_id in enumerate(path):
                meta = graph.nodes[node_id]
                nodes.append({"id": node_id, "label": meta.get("label", node_id), "kind": meta.get("kind", "node")})
                if idx < len(path) - 1:
                    nxt = path[idx + 1]
                    edata = graph.edges[node_id, nxt]
                    edges.append(
                        {
                            "source": node_id,
                            "target": nxt,
                            "permission": edata.get("permission", "privilege"),
                            "detail": edata.get("detail", ""),
                        }
                    )
                    steps.append(
                        {
                            "principal": meta.get("label", node_id),
                            "permission": edata.get("permission", "privilege"),
                            "target": graph.nodes[nxt].get("label", nxt),
                            "detail": edata.get("detail", ""),
                        }
                    )

            hop_labels = " -> ".join(s["principal"] for s in steps) + " -> ADMIN"
            is_passrole = any("PassRole" in s["permission"] or "PutRolePolicy" in s["permission"] for s in steps)
            rule_id = "iam_priv_escalation_passrole" if is_passrole else "iam_wildcard_admin"
            pivot_role = next(
                (graph.nodes[n].get("label", "") for n in path if graph.nodes[n].get("kind") == "role"),
                "stratacspm-dev-role",
            )
            rem = generate_remediation(rule_id, resource_id=pivot_role)

            attack_paths.append(
                {
                    "title": f"Privilege escalation chain: {hop_labels}",
                    "severity": "CRITICAL",
                    "source_principal": u["name"],
                    "target_principal": "Full AWS Account Admin (*:*)",
                    "blast_radius": "Account-wide compromise (IAM, S3, KMS, EC2, CloudTrail)",
                    "cis_control": "CIS 1.16",
                    "nist_control": "AC-6(1)" if is_passrole else "AC-6",
                    "nodes": nodes,
                    "edges": edges,
                    "steps": steps,
                    "remediation_hcl": rem["hcl"],
                    "remediation_cli": rem["cli"],
                }
            )

    return attack_paths
