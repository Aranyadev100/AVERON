# Local product catalog workflow

Product photos remain in `Frontend/src/assets`. The catalog preparation script
copies only reviewed product photos into `Frontend/public/products`, so MongoDB
stores stable paths such as `/products/p_img1.png` instead of uploading every image
to Cloudinary. Original source assets are not modified or removed.

## Prepare and review

From `Backend`:

```powershell
npm run catalog:prepare
```

This scans image files, computes SHA-256 exact duplicates and perceptual-hash
similarity candidates, validates the editable CSV, copies referenced product photos
and writes:

- `Backend/data/asset-scan-report.json` — image dimensions, hashes, exact duplicates,
  near-duplicate candidates, and gallery groupings.
- `Frontend/src/assets/PRODUCT_IMAGE_INVENTORY.md` — human-reviewed visual index and
  handling notes for duplicate files and multi-view galleries.
- `Backend/data/product-catalog-preview.json` — stable `catalogId`s, product fields,
  image paths, and import readiness.
- `Frontend/public/products/catalog.json` — public image picker metadata.
- `admin/src/data/catalogAssets.json` — Admin Dashboard's bundled image picker.

Similarity candidates are suggestions only. They are never automatically merged;
the CSV's primary-image grouping and the documented image review determine products.

Edit `Frontend/src/assets/PRODUCT_CATALOG_TEMPLATE.csv` to review names, descriptions,
category/type and add verified prices, sizes, stock and bestseller values. Use
semicolon-separated image filenames for additional views of the same product. Keep
unknown prices, sizes, stock or bestseller status blank. Run `catalog:prepare` again
to rebuild the preview.

## Import safety

```powershell
npm run catalog:import-preview
```

The preview reports how many complete rows are eligible, how many stable IDs already
exist, and how many would be inserted. Rows with incomplete required commerce data
remain pending review; the script never invents prices, sizes, stock or bestseller
values.

Only after reviewing and approving that preview:

```powershell
npm run catalog:import
```

The import command requires an interactive exact confirmation (`IMPORT N PRODUCTS`),
backs up the current products collection to the ignored `Backend/backups` folder
using BSON Extended JSON, and then inserts only new `catalogId`s. Existing products
are preserved and repeat imports are idempotent.

## Admin and deployment

The Admin Add/Edit form can select prepared local product photos or continue using
the existing file-upload flow. Local image paths are stored in the same product
`image` array and are served by the storefront's static frontend hosting. Set
`VITE_STORE_URL` to the public storefront origin in `admin/.env` when it is not
`http://localhost:5173`. Product images must be included when deploying the frontend
build. Admin create/update/delete endpoints remain protected by `adminAuth`.

The product API returns all matching products and has no hard-coded five-item cap.
The storefront filters and sorts the returned product records in the browser; it
does not paginate or truncate the collection.
