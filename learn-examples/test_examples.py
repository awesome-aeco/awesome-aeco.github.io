"""Run every /learn/ code sample in a clean folder and check what it produces.

    python -m pip install -r learn-examples/requirements.txt
    python learn-examples/test_examples.py
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPTS = ["ifc_create_and_read.py", "ids_validate.py", "bcf_create_and_read.py"]
EXPECTED = HERE / "expected"  # the outputs shown on the /learn/ pages


def normalize(text: str) -> str:
    """Blank out values that change on every run: UUIDs, IFC GlobalIds and timestamps."""
    text = re.sub(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", "<uuid>", text)
    text = re.sub(r"(?<![0-9A-Za-z_$])[0-9A-Za-z_$]{22}(?![0-9A-Za-z_$])", "<guid>", text)
    text = re.sub(r"\d{4}-\d{2}-\d{2}T[0-9:.+-]+", "<time>", text)
    return text.replace("\r\n", "\n").strip()


def matches_expected(actual: str, expected_name: str) -> None:
    expected = (EXPECTED / expected_name).read_text(encoding="utf-8")
    if normalize(actual) != normalize(expected):
        raise SystemExit(
            f"Output differs from expected/{expected_name} (update the file and the /learn/ page):\n"
            f"--- expected\n{normalize(expected)}\n--- actual\n{normalize(actual)}"
        )


def run(script: str, cwd: Path) -> str:
    result = subprocess.run(
        [sys.executable, "-W", "error::DeprecationWarning", str(HERE / script)],
        cwd=cwd, capture_output=True, text=True,
    )
    if result.returncode != 0:
        raise SystemExit(f"{script} failed:\n{result.stdout}\n{result.stderr}")
    print(f"--- {script}\n{result.stdout}")
    return result.stdout


def main() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        cwd = Path(tmp)
        out = {s: run(s, cwd) for s in SCRIPTS}

        # What the pages show must be what the code produces.
        for script in SCRIPTS:
            matches_expected(out[script], script.replace(".py", ".txt"))
        matches_expected((cwd / "demo.ifc").read_text(encoding="utf-8"), "demo.ifc")
        matches_expected((cwd / "fire-safety.ids").read_text(encoding="utf-8"), "fire-safety.ids")
        with zipfile.ZipFile(cwd / "issues.bcf") as z:
            matches_expected("\n".join(z.namelist()), "issues-bcf-contents.txt")

        import ifcopenshell
        import xmlschema
        import ifctester
        from bcf.v3.bcfxml import BcfXml

        # IFC: schema and the two walls with the expected properties
        model = ifcopenshell.open(cwd / "demo.ifc")
        assert model.schema == "IFC4", model.schema
        walls = {w.Name: w for w in model.by_type("IfcWall")}
        assert set(walls) == {"External wall", "Partition wall"}, walls
        assert "IsExternal=True  FireRating=REI 60" in out["ifc_create_and_read.py"]
        assert "IsExternal=False  FireRating=None" in out["ifc_create_and_read.py"]

        # IDS: valid against the buildingSMART IDS 1.0 schema, and only the partition wall fails
        xsd = Path(ifctester.__file__).parent / "ids.xsd"
        xmlschema.XMLSchema(str(xsd)).validate(str(cwd / "fire-safety.ids"))
        ids_out = out["ids_validate.py"]
        assert "Walls have a fire rating: FAIL" in ids_out
        assert walls["Partition wall"].GlobalId in ids_out
        assert walls["External wall"].GlobalId not in ids_out
        report = json.loads((cwd / "fire-safety-report.json").read_text())
        assert report["status"] is False

        # BCF: a BCF 3.0 zip with one topic whose viewpoint selects the partition wall
        with zipfile.ZipFile(cwd / "issues.bcf") as z:
            names = z.namelist()
        assert "bcf.version" in names and any(n.endswith("/markup.bcf") for n in names), names
        assert any(n.endswith(".bcfv") for n in names), names
        bcf = BcfXml.load(cwd / "issues.bcf")
        assert bcf.version.version_id == "3.0"
        (topic,) = bcf.topics.values()
        (viewpoint,) = topic.viewpoints.values()
        selected = [c.ifc_guid for c in viewpoint.visualization_info.components.selection.component]
        assert selected == [walls["Partition wall"].GlobalId], selected
        assert len(topic.comments) == 1

    print("All /learn/ examples passed.")


if __name__ == "__main__":
    os.environ.setdefault("PYTHONWARNINGS", "error::DeprecationWarning")
    main()
