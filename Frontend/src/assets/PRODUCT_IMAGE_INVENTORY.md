# Product image inventory

Inventory of the image files in this folder, checked by SHA-256 and visual review.
This is an asset inventory, not a product seed file: the image files do not provide
verified product names, prices, descriptions, or stock quantities.

## Product-photo files

- `p_img1.png` through `p_img52.png`: 52 numbered primary-photo filenames.
- `p_img2_1.png` through `p_img2_4.png`: four additional gallery filenames for the
  pink men's shirt shown in `p_img2.png`. `p_img2_1.png` is byte-identical to the
  primary image; `p_img2_2.png`, `p_img2_3.png`, and `p_img2_4.png` are distinct
  views of that same shirt.
- The 56 product-photo filenames contain 47 unique image contents. The 52 numbered
  primary filenames represent 44 distinct image contents; the remaining three
  distinct contents are additional views of the `p_img2.png` shirt.

### Exact duplicate files

Keep these files in place, but treat each pair as one image, not two products:

| Same image content | Inventory treatment |
| --- | --- |
| `p_img2.png`, `p_img2_1.png` | Same primary/gallery image |
| `p_img3.png`, `p_img27.png` | Same child floral dress |
| `p_img5.png`, `p_img29.png` | Same women's black graphic tee |
| `p_img6.png`, `p_img30.png` | Same child's pink tee |
| `p_img8.png`, `p_img32.png` | Same men's green-and-white pullover |
| `p_img9.png`, `p_img33.png` | Same child's blue top |
| `p_img13.png`, `p_img37.png` | Same women's pale-blue top |
| `p_img14.png`, `p_img38.png` | Same child's navy overshirt |
| `p_img18.png`, `p_img42.png` | Same child's white graphic tee |

## Unique primary-photo visual index

These are visual descriptions, not verified product names. Category/type suggestions
are only safe where the wearer and garment are clear; `Confirm` means the image alone
is insufficient for a catalog record.

| Canonical file(s) | Visible garment | Suggested category / type |
| --- | --- | --- |
| `p_img1.png` | Women's purple floral off-shoulder top | Women / Topwear |
| `p_img2.png` | Men's pale-pink short-sleeve shirt | Men / Topwear; gallery below |
| `p_img3.png`, `p_img27.png` | Child's floral dress | Kids / Confirm: dress is not a supported type |
| `p_img4.png` | Men's black graphic tee | Men / Topwear |
| `p_img5.png`, `p_img29.png` | Women's black graphic tee | Women / Topwear |
| `p_img6.png`, `p_img30.png` | Child's pink tee | Kids / Topwear |
| `p_img7.png` | Men's black jeans | Men / Bottomwear |
| `p_img8.png`, `p_img32.png` | Men's cream-and-green pullover | Men / Winterwear |
| `p_img9.png`, `p_img33.png` | Child's light-blue tee | Kids / Topwear |
| `p_img10.png` | Men's grey joggers | Men / Bottomwear |
| `p_img11.png` | Men's beige-and-burgundy raglan tee | Men / Topwear |
| `p_img12.png` | Men's white tee | Men / Topwear |
| `p_img13.png`, `p_img37.png` | Women's pale-blue blouse | Women / Topwear |
| `p_img14.png`, `p_img38.png` | Child's navy overshirt | Kids / Topwear |
| `p_img15.png` | Men's navy trousers | Men / Bottomwear |
| `p_img16.png` | Toddler in a white top and beige bottoms | Kids / Confirm: outfit shows two types |
| `p_img17.png` | Men's black athletic joggers | Men / Bottomwear |
| `p_img18.png`, `p_img42.png` | Child's white graphic tee | Kids / Topwear |
| `p_img19.png` | Men's black tee | Men / Topwear |
| `p_img20.png` | Women's black-and-white patterned trousers | Women / Bottomwear |
| `p_img21.png` | Women's burgundy cardigan | Women / Winterwear |
| `p_img22.png` | Blue wide-leg trousers | Confirm category / Bottomwear |
| `p_img23.png` | Child's red basketball jersey | Kids / Topwear |
| `p_img24.png` | Child's white striped shirt | Kids / Topwear |
| `p_img25.png` | Child's pink sweatshirt | Kids / Winterwear |
| `p_img26.png` | Women's denim jacket | Women / Winterwear |
| `p_img28.png` | Men's yellow padded jacket | Men / Winterwear |
| `p_img31.png` | Men's white graphic tee | Men / Topwear |
| `p_img34.png` | Women's grey short-sleeve top | Women / Topwear |
| `p_img35.png` | Blue athletic track jacket | Confirm category / Winterwear |
| `p_img36.png` | Women's pale-pink padded jacket | Women / Winterwear |
| `p_img39.png` | Men's beige button-up shirt | Men / Topwear |
| `p_img40.png` | Men's black padded vest | Men / Winterwear |
| `p_img41.png` | Men's navy tee | Men / Topwear |
| `p_img43.png` | Isolated blue jeans | Confirm category / Bottomwear |
| `p_img44.png` | Women's pink jacket | Women / Winterwear |
| `p_img45.png` | Men's green padded jacket | Men / Winterwear |
| `p_img46.png` | Men's navy knit sweater | Men / Winterwear |
| `p_img47.png` | Isolated pink printed trousers | Confirm category / Bottomwear |
| `p_img48.png` | Men's light-denim jacket | Men / Winterwear |
| `p_img49.png` | Isolated black patterned trousers | Confirm category / Bottomwear |
| `p_img50.png` | Isolated green bottoms | Confirm category / Bottomwear |
| `p_img51.png` | Women's pale-pink quilted jacket | Women / Winterwear |
| `p_img52.png` | Men's dark-denim jacket | Men / Winterwear |

`p_img2.png` gallery: `p_img2_1.png` repeats the front view; `p_img2_2.png` shows a
side/profile view, `p_img2_3.png` the back, and `p_img2_4.png` a close-up. The four
additional filenames are one product gallery, not four products. Items marked
`Confirm` should not be seeded until their actual category/type and product metadata
are supplied.

### Similar-looking, but distinct photos

- Men's printed/sports tees (`p_img4.png`, `p_img31.png`, `p_img41.png`) share a
  broad style, but show different garments/photos.
- Outerwear (`p_img26.png`, `p_img28.png`, `p_img35.png`, `p_img36.png`,
  `p_img40.png`, `p_img44.png`, `p_img45.png`, `p_img46.png`, `p_img48.png`,
  `p_img51.png`, `p_img52.png`) contains different jackets, a vest, and a knit;
  these are not duplicate files.
- Bottomwear photos (`p_img7.png`, `p_img10.png`, `p_img15.png`, `p_img17.png`,
  `p_img20.png`, `p_img22.png`, `p_img43.png`, `p_img47.png`, `p_img49.png`,
  `p_img50.png`) are different garment images. Some are isolated from a model and
  therefore need category confirmation.

The companion `PRODUCT_CATALOG_TEMPLATE.csv` has one row per distinct primary
product-photo group (44 rows). Exact duplicate filenames are not turned into
additional products, and the four distinct pink-shirt gallery views are kept
together in one semicolon-separated image cell. Unknown names, descriptions, prices,
sizes, stock, and bestseller status are blank; category/type are populated only
where visually reliable. This template does not create MongoDB records.

## Other image assets

- Editorial photography: `hero_img.png.png`, `hero_img.webp`, `fashion-hero.png`,
  `fashion-hero.webp`, `about_img.png`, `about_img.webp`, `contact_img.png`,
  `contact_img.webp`.
- Brand and interface artwork: `logo.png`, `bin_icon.png`, `cart_icon.png`,
  `cross_icon.png`, `dropdown_icon.png`, `exchange_icon.png`, `menu_icon.png`,
  `profile_icon.png`, `quality_icon.png`, `search_icon.png`, `star_dull_icon.png`,
  `star_icon.png`, `support_img.png`.
- Payment marks: `razorpay_logo.png`, `stripe_logo.png`.
- The PNG/WebP pairs for the hero, about, and contact artwork are alternate encodings
  of editorial images, not additional products.
- `hero_img.png.png`/`hero_img.webp` and `fashion-hero.png`/`fashion-hero.webp` show
  the same fashion-editorial scene with different crops/resolutions, not separate
  product photographs.

## Current MongoDB mapping

The live API currently returns five documents with five unique MongoDB IDs. All are
categorized as Men / Topwear. Four documents are named `Test product`; their
Cloudinary URLs differ, but the image contents are identical across those records
and match `p_img1.png` (women's floral top) plus `p_img3.png` (child's floral dress).
The remaining `T shart` document has two images that do not exactly match any
numbered local product asset. The four test records were left unchanged at the
owner's direction. No product metadata was invented from image files.
