# Retained visual and model assets

The files under assets are real image/model files. They are not wired into the application or automatically approved for a new public release.

## Collection

| Collection | Contents | Intended use |
|---|---|---|
| assets/reference-sheets | Object/shrine reference sheet; three-lamp-table/hallway sheet | Phase 1 atmosphere and Phase 2 spatial/asset reference |
| assets/sprites | Separate hands, bowl, rangoli, altar and seven sweet sprites | Legacy sprites, contact/framing reference or controlled compositions |
| assets/model-previews | Diya views, first-person carry and shrine model inspections | Geometry/contact comparison |
| assets/scene-previews | Selected non-personal door, table, ignition, hall and shrine frames | Journey/reveal comparison |
| assets/sprites/shrine-and-offerings | 52 transparent decorative/altar sprites | Layered shrine, offerings, lamps, flowers, furniture and ornament |
| assets/models/divali-arms.glb | Metadata-cleaned articulated arms/hands with sleeve/cuff textures embedded | Alternate hand reference for a later Divali template |

The rangoli sprite has an empty centre so the live carried diya can be placed there. Do not bake a second lamp into its centre. The source object reference sheet depicts a central lamp; use the prepared sprite/procedural texture for the empty-centre requirement.

## Stylistic and construction lessons

References contain more detail than the early procedural model renders. Keep both as evidence; the old model screenshot is not a ceiling on visual quality.

A shrine sprite arrangement suits controlled views. It does not automatically behave like a fully modelled room when freely explored from the side. Decide which surfaces need geometry and which can remain layered art in Phase 2.

The arm model includes upper-arm bones/meshes for articulation, but the new first-person framing can keep them outside the viewport. Retaining a joint does not require showing elbows or thighs.

Sleeve pattern, bangles and skin values are design-specific examples. Keep the universal hand component neutral and expose only approved template choices.

## Rights and provenance

Every copied image is tied to its source commit/path/blob SHA in the manifest. Hash matching verifies bytes, not permissions or artistic acceptance. New asset-use/licensing confirmation remains part of Phase 6.

Do not reuse personal images from a missing-file reference in an archived source module. Missing private media are intentional exclusions, not files to fetch automatically.
