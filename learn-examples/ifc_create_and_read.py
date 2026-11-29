"""Create a small IFC4 model with IfcOpenShell, save it, then read it back and query it."""
import ifcopenshell
import ifcopenshell.api
import ifcopenshell.util.element

# --- Create a model: project > site > building > storey > two walls ---
model = ifcopenshell.api.run("project.create_file", version="IFC4")
project = ifcopenshell.api.run("root.create_entity", model, ifc_class="IfcProject", name="Demo project")
ifcopenshell.api.run("unit.assign_unit", model)  # metric defaults: millimetres, m², m³

site = ifcopenshell.api.run("root.create_entity", model, ifc_class="IfcSite", name="Site")
building = ifcopenshell.api.run("root.create_entity", model, ifc_class="IfcBuilding", name="Building A")
storey = ifcopenshell.api.run("root.create_entity", model, ifc_class="IfcBuildingStorey", name="Ground floor")
ifcopenshell.api.run("aggregate.assign_object", model, relating_object=project, products=[site])
ifcopenshell.api.run("aggregate.assign_object", model, relating_object=site, products=[building])
ifcopenshell.api.run("aggregate.assign_object", model, relating_object=building, products=[storey])

for name, fire_rating in [("External wall", "REI 60"), ("Partition wall", None)]:
    wall = ifcopenshell.api.run("root.create_entity", model, ifc_class="IfcWall", name=name)
    ifcopenshell.api.run("spatial.assign_container", model, relating_structure=storey, products=[wall])
    pset = ifcopenshell.api.run("pset.add_pset", model, product=wall, name="Pset_WallCommon")
    properties = {"IsExternal": name.startswith("External")}
    if fire_rating:
        properties["FireRating"] = fire_rating
    ifcopenshell.api.run("pset.edit_pset", model, pset=pset, properties=properties)

model.write("demo.ifc")

# --- Read it back and query it ---
model = ifcopenshell.open("demo.ifc")
print("Schema:", model.schema)
for wall in model.by_type("IfcWall"):
    psets = ifcopenshell.util.element.get_psets(wall)
    storey = ifcopenshell.util.element.get_container(wall)
    common = psets.get("Pset_WallCommon", {})
    print(f"{wall.GlobalId}  {wall.Name:<15} storey={storey.Name}  "
          f"IsExternal={common.get('IsExternal')}  FireRating={common.get('FireRating')}")
