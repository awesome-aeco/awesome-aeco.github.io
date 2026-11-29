"""Write an IDS file with ifctester, then check an IFC model against it.

Run ifc_create_and_read.py first: it writes demo.ifc, which has one wall that passes
and one wall that is missing its fire rating.
"""
import ifcopenshell
from ifctester import ids, reporter

# --- Write the requirements as an IDS file ---
spec = ids.Specification(name="Walls have a fire rating", ifcVersion=["IFC4"])
spec.applicability.append(ids.Entity(name="IFCWALL"))  # which elements the rule applies to
spec.requirements.append(                               # what those elements must contain
    ids.Property(
        propertySet="Pset_WallCommon",
        baseName="FireRating",
        dataType="IFCLABEL",
        cardinality="required",
    )
)
requirements = ids.Ids(title="Fire safety handover", author="info@example.com")
requirements.specifications.append(spec)
requirements.to_xml("fire-safety.ids")

# --- Load the IDS and validate the model against it ---
requirements = ids.open("fire-safety.ids")
model = ifcopenshell.open("demo.ifc")
requirements.validate(model)

for specification in requirements.specifications:
    print(f"{specification.name}: {'PASS' if specification.status else 'FAIL'}")
    for result in specification.requirements:
        for failure in result.failures:
            element = failure["element"]
            print(f"  {element.is_a()} '{element.Name}' ({element.GlobalId}): {failure['reason']}")

# Save a machine-readable report (reporter.Html and reporter.Bcf work the same way).
report = reporter.Json(requirements)
report.report()
report.to_file("fire-safety-report.json")
