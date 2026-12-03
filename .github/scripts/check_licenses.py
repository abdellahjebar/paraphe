#!/usr/bin/env python3
"""
Checks the licences of the components listed in one or more CycloneDX bills of materials against
.github/license-policy.json.

    check_licenses.py bom1.json [bom2.json ...]

Exit code 1 when a component has no declared licence, or only licences that are denied or unknown.
When GITHUB_STEP_SUMMARY is set, a Markdown report is appended to it.
"""
import json
import os
import sys
from collections import Counter, defaultdict

POLICY_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "license-policy.json")


def load_policy():
    with open(POLICY_PATH, encoding="utf-8") as handle:
        return json.load(handle)


def declared_licences(component):
    """The licence names of a component. Several entries are alternatives to choose from."""
    names = []
    for entry in component.get("licenses", []):
        if "license" in entry:
            names.append(entry["license"].get("id") or entry["license"].get("name") or "")
        elif "expression" in entry:
            # "A OR B" is a choice, "A AND B" is a duty: only the choice is treated as alternatives.
            expression = entry["expression"]
            names.extend(part.strip(" ()") for part in expression.split(" OR "))
    return [name for name in names if name]


def classify(name, policy):
    name = policy["aliases"].get(name, name)
    if name in policy["allowed"]:
        return "allowed"
    if name in policy["review"]:
        return "review"
    if any(name.startswith(prefix) for prefix in policy["denied_prefixes"]):
        return "denied"
    return "unknown"


def main(paths):
    policy = load_policy()
    verdicts = Counter()
    failures, reviews = [], defaultdict(list)
    seen = set()
    total = 0
    for path in paths:
        with open(path, encoding="utf-8") as handle:
            bom = json.load(handle)
        for component in bom.get("components", []):
            key = (component.get("name"), component.get("version"))
            if key in seen:
                continue
            seen.add(key)
            total += 1
            label = f"{component.get('group') + '/' if component.get('group') else ''}{component.get('name')}@{component.get('version', '?')}"
            names = declared_licences(component)
            if not names:
                failures.append((label, "no declared licence"))
                verdicts["unknown"] += 1
                continue
            kinds = {classify(n, policy) for n in names}
            if "allowed" in kinds:
                verdicts["allowed"] += 1
            elif "review" in kinds:
                verdicts["review"] += 1
                reviews[" or ".join(names)].append(label)
            else:
                failures.append((label, "licences not accepted: " + ", ".join(names)))
                verdicts["denied" if "denied" in kinds else "unknown"] += 1

    lines = [
        "## Dependency licences",
        "",
        f"{total} components checked. Allowed: {verdicts['allowed']}, to review: {verdicts['review']}, "
        f"refused: {verdicts['denied'] + verdicts['unknown']}.",
        "",
    ]
    if reviews:
        lines += ["### Allowed with a note", "", policy["review_note"], "", "| Licence | Components |", "|---|---|"]
        for licence, labels in sorted(reviews.items()):
            lines.append(f"| {licence} | {', '.join(sorted(labels))} |")
        lines.append("")
    if failures:
        lines += ["### Refused", "", "| Component | Reason |", "|---|---|"]
        lines += [f"| {label} | {reason} |" for label, reason in failures]
        lines.append("")
    report = "\n".join(lines)
    print(report)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as handle:
            handle.write(report + "\n")
    return 1 if failures else 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: check_licenses.py bom.json [bom.json ...]")
    sys.exit(main(sys.argv[1:]))
