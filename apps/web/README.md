# Studio UI

The browser entry point and shared CSS tokens live in [src](src/). The 3D viewport uses the WebGL and Canvas renderers in [src/render](src/render/). The garment document, layer registry and mesh builders are in [src/garments](src/garments/).

## Add a garment template

1. Add one definition in [templates](src/garments/templates/) and register it in [catalog.mjs](src/garments/templates/catalog.mjs). Give the template a stable ID and set its family, silhouette profiles and default materials and options.
2. Compose the template from the existing shell, sleeve, pocket and closure configurations. Use its definition for dimensions, button count and placement. The layer list and mesh read the same configuration.
3. If the design needs a new kind of part, add its editable fields and stable ID to the shared part registry. Build its geometry as a reusable component and add a regression test covering its selection and saved settings.
4. Run `npm test` and `npm run build` from the repository root. Check that the new garment can be selected, edited and restored on reload.

Template geometry currently uses the prototype’s relative coordinates. Existing saved designs use versioned documents and stable template and part IDs. Keep those IDs when adjusting a template. Future measured pattern and anchor rules are tracked in the [feature and deployment plan](../../docs/FEATURES-AND-DEPLOYMENT.md).
