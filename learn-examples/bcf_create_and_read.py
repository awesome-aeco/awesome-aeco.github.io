"""Raise an issue on an IFC element as a BCF 3.0 file, then read the file back.

Run ifc_create_and_read.py first: it writes demo.ifc.
"""
import uuid
from datetime import datetime, timezone

import ifcopenshell
import numpy as np
from bcf.v3.bcfxml import BcfXml
from bcf.v3 import model as bcf_model

model = ifcopenshell.open("demo.ifc")
wall = next(w for w in model.by_type("IfcWall") if w.Name == "Partition wall")

# --- Create a BCF file with one topic (issue) ---
bcf = BcfXml.create_new(project_name="Demo project")
topic = bcf.add_topic(
    title="Partition wall has no fire rating",
    description="Pset_WallCommon.FireRating is missing. Add the rating from the fire strategy.",
    author="checker@example.com",
    topic_type="Issue",
    topic_status="Open",
)

# A viewpoint stores a camera and the IFC GlobalIds of the elements it is about.
viewpoint = topic.add_viewpoint_from_point_and_guids(np.array([0.0, 0.0, 0.0]), wall.GlobalId)

# A comment, linked to that viewpoint.
topic.topic.comments = bcf_model.TopicComments(comment=[
    bcf_model.Comment(
        guid=str(uuid.uuid4()),
        date=datetime.now(timezone.utc).isoformat(),
        author="checker@example.com",
        comment="Fire strategy requires REI 30 for this partition.",
        viewpoint=bcf_model.CommentViewpoint(guid=viewpoint.visualization_info.guid),
    )
])
bcf.save("issues.bcf")

# --- Read it back, as another BIM tool would ---
bcf = BcfXml.load("issues.bcf")
print("BCF version:", bcf.version.version_id)
for guid, handler in bcf.topics.items():
    t = handler.topic
    print(f"[{t.topic_status}] {t.title}  (by {t.creation_author})")
    for comment in handler.comments:
        print(f"  comment: {comment.comment}")
    for vp in handler.viewpoints.values():
        selected = vp.visualization_info.components.selection.component
        print("  viewpoint selects:", [c.ifc_guid for c in selected])
