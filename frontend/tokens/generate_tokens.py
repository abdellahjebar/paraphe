"""
Generates the Paraphe design tokens in three tiers (reference, role, component) for the light and the dark theme.

    python tokens/generate_tokens.py            write the files
    python tokens/generate_tokens.py --check    fail when a generated file is not what the generator produces

Writes, next to this script:
  paraphe.light.tokens.json, paraphe.dark.tokens.json   Design Tokens Format Module 2025.10 (one self-contained file per
                                                         theme: the specification defines no theme mechanism)
  contrast-pairs.json                                    every pair of roles that must keep its contrast
  contrast-report.md                                     the measured value of each pair
and, in src/styles/: tokens.css (roles and components only; the reference tier is never exposed to the interface).

The generated files are never edited by hand. A pair that fails its threshold stops the generation.
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import color as P  # noqa: E402  (colour arithmetic)

CSS_PATH = os.path.join(HERE, "..", "src", "styles", "tokens.css")

# ----------------------------------------------------------------------------------------------- reference tier
STEPS = [99, 98, 97, 96, 95, 93, 90, 86, 82, 78, 72, 66, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15]

FAMILIES = {          # nom: (teinte OKLCH, chroma maximal)
    "neutre": (260, 0.004),
    "gris":   (260, 0.012),
    "vert":   (170, 0.15),
    "bleu":   (255, 0.15),
    "ambre":  (84, 0.14),
    "rouge":  (16, 0.19),
    "prune":  (335, 0.17),
}

def chroma_factor(L):
    if L >= 0.95: return 0.22
    if L >= 0.88: return 0.45
    if L >= 0.75: return 0.70
    if L >= 0.45: return 1.00
    if L >= 0.35: return 0.60
    return 0.30

def ref_scale(name):
    hue, c = FAMILIES[name]
    return {s: P.make(s / 100, c * chroma_factor(s / 100), hue) for s in STEPS}

REF = {name: ref_scale(name) for name in FAMILIES}
WHITE_STEP = ("neutre", 99)

def col(family, step):
    return REF[family][step]

def ratio(a, b):
    return P.contrast(a, b)

# ----------------------------------------------------------------------------------------------- selection helpers
def first_step(family, order, ok):
    """First step of `family`, scanning `order`, whose colour satisfies ok(colour); raises when none does."""
    for s in order:
        if ok(REF[family][s]):
            return (family, s)
    raise SystemExit(f"aucune étape de {family} ne satisfait la contrainte")

LIGHT_TO_DARK = STEPS                  # 99 -> 15
DARK_TO_LIGHT = list(reversed(STEPS))  # 15 -> 99

def build_roles(mode):
    light = mode == "clair"
    R = {}   # nom du rôle -> (famille, étape)
    scan_text = LIGHT_TO_DARK if light else DARK_TO_LIGHT

    # --- surfaces
    if light:
        R["surface.page"] = ("neutre", 98); R["surface.raised"] = ("neutre", 99)
        R["surface.subtle"] = ("neutre", 96); R["surface.hover"] = ("neutre", 93)
        R["border.separator"] = ("neutre", 90)
    else:
        R["surface.page"] = ("neutre", 20); R["surface.raised"] = ("neutre", 25)
        R["surface.subtle"] = ("neutre", 30); R["surface.hover"] = ("neutre", 35)
        R["border.separator"] = ("neutre", 40)
    page, raised, subtle, hover = (col(*R[k]) for k in ("surface.page", "surface.raised", "surface.subtle", "surface.hover"))
    surfaces = (page, raised, subtle, hover)

    # --- text: primary near 13:1 (decision D4), secondary >= 7, tertiary >= 4.5 on the hardest surface
    R["text.primary"] = first_step("neutre", scan_text, lambda c: ratio(c, page) >= 12.0 and ratio(c, raised) >= 12.0)
    R["text.secondary"] = first_step("neutre", scan_text, lambda c: all(ratio(c, s) >= 7 for s in surfaces))
    R["text.tertiary"] = first_step("neutre", scan_text, lambda c: all(ratio(c, s) >= 4.5 for s in surfaces))
    R["text.disabled"] = first_step("neutre", scan_text, lambda c: ratio(c, page) >= 2.0)

    # --- field border: 3:1 against the page and the raised surface (WCAG 1.4.11)
    R["border.field"] = first_step("neutre", scan_text, lambda c: ratio(c, page) >= 3.1 and ratio(c, raised) >= 3.1)

    # --- primary action in ink
    R["action.primary.bg"] = ("neutre", 20) if light else ("neutre", 93)
    R["action.primary.bg-hover"] = ("neutre", 30) if light else ("neutre", 86)
    R["action.primary.bg-pressed"] = ("neutre", 40) if light else ("neutre", 78)
    R["action.primary.text"] = ("neutre", 99) if light else ("neutre", 20)
    R["focus.ring"] = ("neutre", 20) if light else ("neutre", 93)

    # --- the five state families (D3)
    for state, fam in (("accepted", "vert"), ("pending", "bleu"), ("attention", "ambre"), ("blocked", "rouge"), ("neutral", "gris")):
        if light:
            R[f"status.{state}.bg"] = (fam, 97); R[f"status.{state}.border"] = (fam, 78)
        else:
            R[f"status.{state}.bg"] = (fam, 25); R[f"status.{state}.border"] = (fam, 40)
        bg = col(*R[f"status.{state}.bg"])
        R[f"status.{state}.text"] = first_step(fam, scan_text, lambda c: ratio(c, bg) >= 7 and ratio(c, page) >= 4.5)
        R[f"status.{state}.mark"] = first_step(
            fam, scan_text, lambda c: ratio(c, page) >= 3 and ratio(c, bg) >= 3 and ratio(c, raised) >= 3)

    # --- strong attention (late): solid fill, ink text
    ink_text = col("neutre", 15 if light else 20)
    R["status.attention-strong.text"] = ("neutre", 15 if light else 20)
    order = [99, 98, 97, 96, 95, 93, 90, 86, 82, 78, 72, 66, 60] if light else [50, 55, 60, 66, 72, 78, 82, 86, 90]
    R["status.attention-strong.bg"] = first_step("ambre", order, lambda c: ratio(c, ink_text) >= 7 and ratio(c, page) >= 1.8)

    # --- brand signature (prune): only on the mark, never a button or a state
    ink_square = col("neutre", 20)
    R["brand.signature-on-ink"] = first_step("prune", DARK_TO_LIGHT, lambda c: ratio(c, ink_square) >= 4.5)
    R["brand.signature"] = first_step("prune", sorted(STEPS, key=lambda s: abs(s - 60)), lambda c: ratio(c, page) >= 3.0)
    return R

# ----------------------------------------------------------------------------------------------- DTCG helpers
def hexs(rgb): return P.rgb_to_hex(rgb).lower()

def color_token(rgb, desc=None):
    t = {"$type": "color", "$value": {"colorSpace": "srgb", "components": [round(v, 4) for v in rgb], "hex": hexs(rgb)}}
    if desc: t["$description"] = desc
    return t

def alias(path): return {"$value": "{" + path + "}"}

def dim(v, unit="px"):
    return {"$type": "dimension", "$value": {"value": v, "unit": unit}}

def rem(px): return dim(round(px / 16, 4), "rem")

def setdeep(d, path, value):
    keys = path.split(".")
    for k in keys[:-1]:
        d = d.setdefault(k, {})
    d[keys[-1]] = value

# ----------------------------------------------------------------------------------------------- the token set
SPACE = [2, 4, 8, 12, 16, 24, 32, 48, 64]
RADIUS = {"4": 4, "6": 6, "8": 8, "12": 12}
SIZES = [12, 14, 16, 18, 20, 24, 28]
LINE = {12: 16, 14: 20, 16: 24, 18: 28, 20: 28, 24: 32, 28: 36}   # taille -> interligne (px), D2

TYPE_ROLES = {   # role: (taille, graisse, interligne px, famille)
    "label": (12, 400, 16, "sans"),
    "body-dense": (14, 400, 20, "sans"),
    "body": (16, 400, 24, "sans"),
    "body-strong": (16, 600, 24, "sans"),
    "lead": (18, 400, 28, "sans"),
    "title-section": (20, 600, 28, "sans"),
    "title-page-phone": (24, 600, 32, "sans"),
    "title-page": (28, 600, 36, "sans"),
    "metric": (28, 600, 32, "sans"),
    "code": (14, 400, 20, "mono"),
}

def build(mode):
    roles = build_roles(mode)
    T = {}
    # --- reference: colours
    for fam, scale in REF.items():
        for s, rgb in scale.items():
            setdeep(T, f"color.ref.{fam}.l{s}", color_token(rgb))
    setdeep(T, "color.ref.$description", {"$value": "x"}) if False else None
    # --- reference: other scales
    for px in SPACE: setdeep(T, f"space.ref.{px}", rem(px))
    for k, px in RADIUS.items(): setdeep(T, f"radius.ref.{k}", rem(px))
    setdeep(T, "radius.ref.full", {"$type": "dimension", "$value": {"value": 999, "unit": "px"}})
    for px in SIZES: setdeep(T, f"font.size.ref.{px}", rem(px))
    setdeep(T, "font.family.ref.sans", {"$type": "fontFamily", "$value": ["IBM Plex Sans", "system-ui", "sans-serif"]})
    setdeep(T, "font.family.ref.mono", {"$type": "fontFamily", "$value": ["IBM Plex Mono", "ui-monospace", "monospace"]})
    setdeep(T, "font.weight.ref.regular", {"$type": "fontWeight", "$value": 400})
    setdeep(T, "font.weight.ref.strong", {"$type": "fontWeight", "$value": 600})
    for bp, px in (("sm", 640), ("md", 1024), ("lg", 1440)): setdeep(T, f"breakpoint.ref.{bp}", dim(px))
    for ms in (100, 150, 200): setdeep(T, f"motion.duration.ref.{ms}", {"$type": "duration", "$value": {"value": ms, "unit": "ms"}})
    setdeep(T, "motion.easing.ref.standard", {"$type": "cubicBezier", "$value": [0.2, 0, 0, 1]})
    for px in (24, 40, 44, 48, 64): setdeep(T, f"size.ref.{px}", rem(px))
    setdeep(T, "size.ref.measure", dim(32, "rem") if False else {"$type": "dimension", "$value": {"value": 32, "unit": "rem"}})

    # --- role tier: colours (aliases to the reference)
    for name, (fam, step) in roles.items():
        setdeep(T, f"color.{name}", alias(f"color.ref.{fam}.l{step}") | {"$type": "color"})
    # --- role tier: radius, space, type, motion, size, elevation
    setdeep(T, "radius.tag", alias("radius.ref.4") | {"$type": "dimension"})
    setdeep(T, "radius.control", alias("radius.ref.6") | {"$type": "dimension"})
    setdeep(T, "radius.surface", alias("radius.ref.8") | {"$type": "dimension"})
    setdeep(T, "radius.overlay", alias("radius.ref.12") | {"$type": "dimension"})
    setdeep(T, "radius.point", alias("radius.ref.full") | {"$type": "dimension"})
    for name, px in (("inline", 8), ("stack", 16), ("section", 32), ("cell-x", 12), ("control-x", 16)):
        setdeep(T, f"space.{name}", alias(f"space.ref.{px}") | {"$type": "dimension"})
    setdeep(T, "size.control", alias("size.ref.40") | {"$type": "dimension"})
    setdeep(T, "size.touch", alias("size.ref.44") | {"$type": "dimension"})
    setdeep(T, "size.hit-min", alias("size.ref.24") | {"$type": "dimension"})
    setdeep(T, "size.row", alias("size.ref.40") | {"$type": "dimension"})
    setdeep(T, "size.row-touch", alias("size.ref.48") | {"$type": "dimension"})
    setdeep(T, "size.row-two-lines", alias("size.ref.64") | {"$type": "dimension"})
    setdeep(T, "size.measure", alias("size.ref.measure") | {"$type": "dimension"})
    setdeep(T, "motion.duration.press", alias("motion.duration.ref.100") | {"$type": "duration"})
    setdeep(T, "motion.duration.state", alias("motion.duration.ref.150") | {"$type": "duration"})
    setdeep(T, "motion.duration.overlay", alias("motion.duration.ref.200") | {"$type": "duration"})
    setdeep(T, "motion.easing.standard", alias("motion.easing.ref.standard") | {"$type": "cubicBezier"})
    for role, (size, weight, lh, fam) in TYPE_ROLES.items():
        setdeep(T, f"type.{role}", {"$type": "typography", "$value": {
            "fontFamily": "{font.family.ref." + fam + "}",
            "fontSize": "{font.size.ref." + str(size) + "}",
            "fontWeight": "{font.weight.ref." + ("strong" if weight == 600 else "regular") + "}",
            "letterSpacing": {"value": 0, "unit": "px"},
            "lineHeight": round(lh / size, 4)}})
    dark = mode == "sombre"
    a1, a2 = (0.5, 0.35) if dark else (0.12, 0.08)
    setdeep(T, "elevation.overlay", {"$type": "shadow", "$value": [
        {"color": {"colorSpace": "srgb", "components": [0, 0, 0], "alpha": a1}, "offsetX": {"value": 0, "unit": "px"},
         "offsetY": {"value": 8, "unit": "px"}, "blur": {"value": 24, "unit": "px"}, "spread": {"value": 0, "unit": "px"}},
        {"color": {"colorSpace": "srgb", "components": [0, 0, 0], "alpha": a2}, "offsetX": {"value": 0, "unit": "px"},
         "offsetY": {"value": 2, "unit": "px"}, "blur": {"value": 6, "unit": "px"}, "spread": {"value": 0, "unit": "px"}}]})

    # --- component tier (aliases to the role tier only)
    C = {
        "button.primary.bg": "color.action.primary.bg", "button.primary.bg-hover": "color.action.primary.bg-hover",
        "button.primary.bg-pressed": "color.action.primary.bg-pressed", "button.primary.text": "color.action.primary.text",
        "button.secondary.bg": "color.surface.raised", "button.secondary.border": "color.text.primary",
        "button.secondary.text": "color.text.primary", "button.secondary.bg-hover": "color.surface.hover",
        "field.bg": "color.surface.raised", "field.border": "color.border.field", "field.border-focus": "color.focus.ring",
        "field.text": "color.text.primary", "field.placeholder": "color.text.tertiary",
        "table.header-text": "color.text.secondary", "table.row-bg-hover": "color.surface.hover", "table.line": "color.border.separator",
        "card.bg": "color.surface.raised", "card.border": "color.border.separator",
        "overlay.bg": "color.surface.raised", "overlay.border": "color.border.separator",
        "focus-ring.color": "color.focus.ring",
    }
    for k, target in C.items():
        setdeep(T, f"component.{k}", alias(target) | {"$type": "color"})
    for k, (target, typ) in {
        "button.radius": ("radius.control", "dimension"), "button.height": ("size.control", "dimension"),
        "button.height-touch": ("size.touch", "dimension"), "button.padding-x": ("space.control-x", "dimension"),
        "field.radius": ("radius.control", "dimension"), "field.height": ("size.control", "dimension"),
        "field.height-touch": ("size.touch", "dimension"),
        "badge.radius": ("radius.tag", "dimension"), "table.row": ("size.row", "dimension"),
        "table.row-touch": ("size.row-touch", "dimension"), "table.row-two-lines": ("size.row-two-lines", "dimension"),
        "table.cell-x": ("space.cell-x", "dimension"),
        "card.radius": ("radius.surface", "dimension"), "overlay.radius": ("radius.overlay", "dimension"),
        "overlay.shadow": ("elevation.overlay", "shadow"),
    }.items():
        setdeep(T, f"component.{k}", alias(target) | {"$type": typ})
    setdeep(T, "component.focus-ring.width", dim(2)); setdeep(T, "component.focus-ring.offset", dim(2))
    for state in ("accepted", "pending", "attention", "blocked", "neutral"):
        for part in ("bg", "border", "text", "mark"):
            setdeep(T, f"component.badge.{state}.{part}", alias(f"color.status.{state}.{part}") | {"$type": "color"})
    setdeep(T, "component.badge.attention-strong.bg", alias("color.status.attention-strong.bg") | {"$type": "color"})
    setdeep(T, "component.badge.attention-strong.text", alias("color.status.attention-strong.text") | {"$type": "color"})
    return T, roles

# ----------------------------------------------------------------------------------------------- contrast checks
PAIRS = [   # (description, foreground role, background role, minimum ratio)
    ("Texte principal sur la page", "text.primary", "surface.page", 12.0),
    ("Texte principal sur surface", "text.primary", "surface.raised", 12.0),
    ("Texte secondaire sur survol (le plus exigeant)", "text.secondary", "surface.hover", 7.0),
    ("Texte tertiaire sur survol (le plus exigeant)", "text.tertiary", "surface.hover", 4.5),
    ("Bordure de champ sur la page (1.4.11)", "border.field", "surface.page", 3.0),
    ("Bordure de champ sur surface (1.4.11)", "border.field", "surface.raised", 3.0),
    ("Anneau de focus sur la page (1.4.11)", "focus.ring", "surface.page", 3.0),
    ("Anneau de focus sur surface (1.4.11)", "focus.ring", "surface.raised", 3.0),
    ("Texte du bouton principal", "action.primary.text", "action.primary.bg", 7.0),
    ("Texte du bouton principal au survol", "action.primary.text", "action.primary.bg-hover", 7.0),
    ("Texte du bouton principal pressé", "action.primary.text", "action.primary.bg-pressed", 4.5),
    ("Fond du bouton principal sur la page (identification)", "action.primary.bg", "surface.page", 3.0),
]
for st in ("accepted", "pending", "attention", "blocked", "neutral"):
    PAIRS += [
        (f"État {st} : texte sur son fond", f"status.{st}.text", f"status.{st}.bg", 7.0),
        (f"État {st} : texte sur la page", f"status.{st}.text", "surface.page", 4.5),
        (f"État {st} : repère sur la page", f"status.{st}.mark", "surface.page", 3.0),
        (f"État {st} : repère sur son fond", f"status.{st}.mark", f"status.{st}.bg", 3.0),
        (f"État {st} : repère sur surface", f"status.{st}.mark", "surface.raised", 3.0),
    ]
PAIRS += [
    ("Retard (ambre plein) : texte sur fond", "status.attention-strong.text", "status.attention-strong.bg", 7.0),
    ("Signature de marque sur la page", "brand.signature", "surface.page", 3.0),
    ("Signature de marque sur le carré encre de l'icône", "brand.signature-on-ink", "__ink_square__", 4.5),
]

def check(mode, roles):
    rows, failures = [], []
    ink_square = col("neutre", 20)
    for desc, fg, bg, minimum in PAIRS:
        f = col(*roles[fg])
        b = ink_square if bg == "__ink_square__" else col(*roles[bg])
        r = ratio(f, b)
        ok = r >= minimum - 1e-9
        rows.append((desc, hexs(f), hexs(b), r, minimum, ok))
        if not ok: failures.append((desc, r, minimum))
    return rows, failures

# ----------------------------------------------------------------------------------------------- CSS output
def resolve(T, value, seen=()):
    if isinstance(value, str) and value.startswith("{") and value.endswith("}"):
        node = T
        for k in value[1:-1].split("."):
            node = node[k]
        return resolve(T, node["$value"])
    return value

def css_value(typ, v):
    if typ == "color": return v["hex"]
    if typ == "dimension": return f"{v['value']}{v['unit']}"
    if typ == "duration": return f"{v['value']}{v['unit']}"
    if typ == "cubicBezier": return "cubic-bezier(" + ", ".join(str(x) for x in v) + ")"
    if typ == "fontFamily": return ", ".join(f'"{x}"' if " " in x else x for x in v)
    if typ == "fontWeight": return str(v)
    if typ == "shadow":
        parts = []
        for s in v:
            c = s["color"]["components"]; a = s["color"].get("alpha", 1)
            parts.append(f"{s['offsetX']['value']}px {s['offsetY']['value']}px {s['blur']['value']}px {s['spread']['value']}px rgba({round(c[0]*255)}, {round(c[1]*255)}, {round(c[2]*255)}, {a})")
        return ", ".join(parts)
    return str(v)

def css_vars(T):
    out = {}
    def walk(node, path):
        if "$value" in node:
            typ = node.get("$type")
            first = path[0]
            if "ref" in path or (first == "color" and path[1] == "ref"):
                return                         # the reference tier is never exposed as a CSS variable
            val = resolve(T, node["$value"])
            name = "--" + "-".join(path)
            if typ == "typography":
                size = resolve(T, val["fontSize"]); fam = resolve(T, val["fontFamily"]); wt = resolve(T, val["fontWeight"])
                out[name + "-size"] = css_value("dimension", size)
                out[name + "-line"] = str(val["lineHeight"])
                out[name + "-weight"] = str(wt)
                out[name + "-family"] = css_value("fontFamily", fam)
            else:
                if isinstance(val, str) and val.startswith("{"):
                    val = resolve(T, val)
                out[name] = css_value(typ, val)
            return
        for k, v in node.items():
            if not k.startswith("$"):
                walk(v, path + [k])
    walk(T, [])
    return out

# ----------------------------------------------------------------------------------------------- main
def css_block(selector, d, scheme=None):
    lines = [f"  {k}: {v};" for k, v in d.items()]
    if scheme:
        lines.append(f"  color-scheme: {scheme};")
    return selector + " {\n" + "\n".join(lines) + "\n}\n"


def generate():
    """All the generated files, as {path: text}; exits when a contrast pair fails."""
    files, css, failures = {}, {}, []
    report = ["# Contrast report of the Paraphe tokens", "",
              "Generated by `generate_tokens.py`. Every row is a pair of roles that is checked; the generation stops if one fails.", ""]
    for mode, fname in (("clair", "light"), ("sombre", "dark")):
        T, roles = build(mode)
        files[os.path.join(HERE, f"paraphe.{fname}.tokens.json")] = json.dumps(T, ensure_ascii=False, indent=2) + "\n"
        rows, fails = check(mode, roles)
        failures += [(mode,) + f for f in fails]
        report += [f"## {fname.capitalize()} theme", "", "| Pair | Foreground | Background | Measured | Minimum | Result |", "|---|---|---|---|---|---|"]
        for desc, f, b, r, m, ok in rows:
            report.append(f"| {desc} | {f} | {b} | {r:.2f} | {m} | {'ok' if ok else '**FAILED**'} |")
        report += ["", f"Roles and the reference step each one points to ({fname}):", "", "| Role | Reference | Value |", "|---|---|---|"]
        for name, (fam, step) in roles.items():
            report.append(f"| `color.{name}` | `color.ref.{fam}.l{step}` | {hexs(col(fam, step))} |")
        report.append("")
        css[mode] = css_vars(T)
    if failures:
        print("CONTRAST FAILURES:")
        for f in failures:
            print("  ", f)
        sys.exit(1)
    light, dark = css["clair"], css["sombre"]
    dark_only = {k: v for k, v in dark.items() if light.get(k) != v}
    text = ("/* Generated by tokens/generate_tokens.py. Do not edit by hand. Roles and components only: the reference tier\n"
            " * is never exposed here, so the interface cannot ask for a green, only for the mark of the accepted state. */\n\n"
            + css_block(":root", light, "light") + "\n"
            + css_block(".dark", dark_only, "dark") + "\n"
            + "@media (prefers-reduced-motion: reduce) {\n"
            + "  :root {\n    --motion-duration-press: 0ms;\n    --motion-duration-state: 0ms;\n    --motion-duration-overlay: 0ms;\n  }\n}\n")
    files[os.path.abspath(CSS_PATH)] = text
    files[os.path.join(HERE, "contrast-report.md")] = "\n".join(report) + "\n"
    pairs = [{"description": d, "foreground": f"color.{fg}",
              "background": ("color.ref.neutre.l20" if bg == "__ink_square__" else f"color.{bg}"), "minimum": m}
             for d, fg, bg, m in PAIRS]
    files[os.path.join(HERE, "contrast-pairs.json")] = json.dumps(pairs, indent=2) + "\n"
    return files


def main():
    files = generate()
    if "--check" in sys.argv:
        stale = [p for p, text in files.items()
                 if not os.path.exists(p) or open(p, encoding="utf-8", newline="").read().replace("\r\n", "\n") != text]
        if stale:
            print("Generated files out of date (run: python tokens/generate_tokens.py):")
            for p in stale:
                print("  ", os.path.relpath(p, os.path.join(HERE, "..")))
            sys.exit(1)
        print("tokens up to date")
        return
    for path, text in files.items():
        with open(path, "w", encoding="utf-8", newline="\n") as handle:
            handle.write(text)
    print(f"ok: {len(files)} files, {len(PAIRS)} contrast pairs checked per theme")


if __name__ == "__main__":
    main()
