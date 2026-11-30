/**
 * How-to and comparison guides under /guides/. Each guide answers one question people ask
 * search engines and AI assistants, answer first, with a comparison table built from the
 * catalog. Add a guide here and a page in src/pages/guides/<slug>/index.astro.
 */
export interface Guide {
  slug: string;
  /** H1 and schema headline: the question as people ask it. */
  headline: string;
  /** <title> before the site suffix, about 60 characters. */
  title: string;
  description: string;
  /** The direct answer, 2–3 sentences. Shown first and used on the index page. */
  answer: string;
  /** Catalog ids compared in the table, in the order shown. */
  toolIds: string[];
  /** Matching /learn/ topic slugs for "read next" links. */
  learn: string[];
  /** Last content review, YYYY-MM-DD. Update it whenever claims are re-checked. */
  updated: string;
}

export const GUIDES: Guide[] = [
  {
    slug: 'open-source-ifc-viewers',
    headline: 'Open-source IFC viewers compared',
    title: 'Open-Source IFC Viewers Compared: Web and Desktop',
    description:
      'Free, open-source IFC viewers for the browser and desktop compared by licence, IFC versions, setup and maintenance, with guidance on which to choose.',
    answer:
      'For opening an IFC file quickly in a browser, use Online 3D Viewer or IFClite: both open the file directly, with nothing to install. To embed a viewer in your own web application, build on That Open Engine (web-ifc and its components) or the xeokit BIM Viewer. To view and also edit the model, use Bonsai in Blender or FreeCAD on the desktop.',
    toolIds: [
      'online-3d-viewer',
      'ifclite',
      'xeokit-bim-viewer',
      'open-bim-components',
      'ifc-js',
      'bimsurfer',
      'freecad',
      'bonsai-formerly-blenderbim',
    ],
    learn: ['ifc', 'bcf'],
    updated: '2026-11-30',
  },
  {
    slug: 'open-source-alternatives-to-revit',
    headline: 'Open-source alternatives to Revit',
    title: 'Open-Source Alternatives to Revit for BIM (Free, IFC-Based)',
    description:
      'Free, open-source BIM authoring tools that can replace or work alongside Autodesk Revit: Bonsai, FreeCAD and the IfcOpenShell ecosystem, with their limits.',
    answer:
      'The two open-source BIM authoring tools in production use are Bonsai, an add-on that turns Blender into a native IFC editor, and FreeCAD with its built-in BIM workbench. Neither copies Revit feature for feature: both work on open IFC models, so the usual approach is to adopt them for some projects or tasks and exchange models with Revit users through IFC.',
    toolIds: ['bonsai-formerly-blenderbim', 'freecad', 'ifcopenshell', 'open-cad-studio', 'speckle'],
    learn: ['ifc', 'ids', 'bcf'],
    updated: '2026-11-30',
  },
  {
    slug: 'validate-ifc-with-ids',
    headline: 'How to validate IFC models with IDS using open-source tools',
    title: 'Validate IFC Models With IDS: Open-Source Tools Compared',
    description:
      'Check IFC models against buildingSMART IDS requirements with free, open-source tools: IfcTester, IFClite and Bonsai, plus how to check the IDS file itself.',
    answer:
      'To check an IFC model against an IDS file with open-source software, use IfcTester from the IfcOpenShell project on the command line or in Python, IFClite in a web browser, or Bonsai inside Blender. To check that the IDS file itself is valid, use the buildingSMART IDS Audit tool. All of them support IDS 1.0, which buildingSMART published as a final standard in June 2024.',
    toolIds: ['ifcopenshell', 'ifclite', 'bonsai-formerly-blenderbim', 'ids-audit-tool', 'ids-mcp-server', 'information-delivery-specification-ids'],
    learn: ['ids', 'ifc', 'bcf'],
    updated: '2026-11-30',
  },
  {
    slug: 'convert-ifc-to-gltf',
    headline: 'How to convert IFC to glTF with open-source tools',
    title: 'Convert IFC to glTF (GLB) With Open-Source Tools',
    description:
      'Convert IFC models to glTF/GLB for web and game engines with IfcConvert, in the browser with Online 3D Viewer or IFClite, or in Blender with Bonsai.',
    answer:
      'To convert an IFC file to glTF, run IfcConvert from the IfcOpenShell project: IfcConvert model.ifc model.glb writes a binary glTF 2.0 file, Y-up, with each element named after its IFC GlobalId. To convert in a web browser without installing anything, open the IFC in Online 3D Viewer and export GLB. glTF keeps geometry and colours but not IFC properties, so keep the IFC file as the source of truth.',
    toolIds: ['ifcopenshell', 'online-3d-viewer', 'ifclite', 'bonsai-formerly-blenderbim', 'xeokit-convert', 'mago-3dtiler'],
    learn: ['ifc'],
    updated: '2026-11-30',
  },
];

export const guidePath = (slug: string) => `/guides/${slug}/`;
