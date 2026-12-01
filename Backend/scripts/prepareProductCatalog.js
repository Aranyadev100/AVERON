import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projectRoot = path.resolve(backendRoot, "..");
const assetsRoot = path.join(projectRoot, "Frontend", "src", "assets");
const publicProductsRoot = path.join(projectRoot, "Frontend", "public", "products");
const backendDataRoot = path.join(backendRoot, "data");
const adminDataRoot = path.join(projectRoot, "admin", "src", "data");
const csvPath = path.join(assetsRoot, "PRODUCT_CATALOG_TEMPLATE.csv");
const imageExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"]);
const productImagePattern = /^p_img\d+(?:_\d+)?\.(?:png|jpe?g|webp)$/i;
const galleryGroups = new Map([
    ["asset:p_img2", ["p_img2.png", "p_img2_1.png", "p_img2_2.png", "p_img2_3.png", "p_img2_4.png"]],
]);
const validCategories = new Set(["Men", "Women", "Kids"]);
const validSubcategories = new Set(["Topwear", "Bottomwear", "Winterwear"]);
const validSizes = new Set(["S", "M", "L", "XL", "XXL"]);
const visualDescriptions = new Map([
    ["p_img1.png", "Women's purple floral off-shoulder top"],
    ["p_img2.png", "Men's pale-pink short-sleeve shirt"],
    ["p_img3.png", "Child's light-colored floral dress"],
    ["p_img4.png", "Men's black graphic T-shirt"],
    ["p_img5.png", "Women's black graphic T-shirt"],
    ["p_img6.png", "Child's pink short-sleeve top"],
    ["p_img7.png", "Men's black trousers"],
    ["p_img8.png", "Men's cream pullover with green chest stripe"],
    ["p_img9.png", "Child's light-blue short-sleeve top"],
    ["p_img10.png", "Men's grey jogger-style trousers"],
    ["p_img11.png", "Men's beige-and-burgundy raglan T-shirt"],
    ["p_img12.png", "Men's white short-sleeve T-shirt"],
    ["p_img13.png", "Women's pale-blue short-sleeve blouse"],
    ["p_img14.png", "Child's navy short-sleeve overshirt"],
    ["p_img15.png", "Men's navy trousers"],
    ["p_img16.png", "Child's white top and beige bottoms"],
    ["p_img17.png", "Men's black athletic trousers"],
    ["p_img18.png", "Child's white graphic T-shirt"],
    ["p_img19.png", "Men's black short-sleeve T-shirt"],
    ["p_img20.png", "Women's black-and-white patterned trousers"],
    ["p_img21.png", "Women's burgundy cardigan"],
    ["p_img22.png", "Blue wide-leg trousers"],
    ["p_img23.png", "Child's red sleeveless sports jersey"],
    ["p_img24.png", "Child's light-colored striped short-sleeve shirt"],
    ["p_img25.png", "Child's pink sweatshirt"],
    ["p_img26.png", "Women's light-blue denim jacket"],
    ["p_img28.png", "Men's yellow padded jacket"],
    ["p_img31.png", "Men's white graphic T-shirt"],
    ["p_img34.png", "Women's grey short-sleeve top"],
    ["p_img35.png", "Blue athletic zip jacket"],
    ["p_img36.png", "Women's pale-pink padded jacket"],
    ["p_img39.png", "Men's beige long-sleeve button-front shirt"],
    ["p_img40.png", "Men's black padded vest"],
    ["p_img41.png", "Men's navy graphic T-shirt"],
    ["p_img43.png", "Blue jeans shown without a model"],
    ["p_img44.png", "Women's pink zip-front jacket"],
    ["p_img45.png", "Men's green padded jacket"],
    ["p_img46.png", "Men's navy knit sweater"],
    ["p_img47.png", "Pink printed trousers shown without a model"],
    ["p_img48.png", "Men's light-blue denim-style jacket"],
    ["p_img49.png", "Black patterned trousers shown without a model"],
    ["p_img50.png", "Green wide-leg bottoms shown without a model"],
    ["p_img51.png", "Women's pale-pink quilted jacket"],
    ["p_img52.png", "Men's dark-blue denim-style jacket"],
]);

const parseCsv = (source) => {
    const records = [];
    let record = [];
    let field = "";
    let quoted = false;

    for (let index = 0; index < source.length; index += 1) {
        const character = source[index];
        if (quoted) {
            if (character === '"' && source[index + 1] === '"') {
                field += '"';
                index += 1;
            } else if (character === '"') {
                quoted = false;
            } else {
                field += character;
            }
        } else if (character === '"' && field.length === 0) {
            quoted = true;
        } else if (character === ",") {
            record.push(field);
            field = "";
        } else if (character === "\n" || character === "\r") {
            if (character === "\r" && source[index + 1] === "\n") index += 1;
            record.push(field);
            if (record.some((value) => value.length > 0)) records.push(record);
            record = [];
            field = "";
        } else {
            field += character;
        }
    }

    if (quoted) throw new Error("Catalog CSV has an unclosed quoted field");
    if (field.length > 0 || record.length > 0) {
        record.push(field);
        if (record.some((value) => value.length > 0)) records.push(record);
    }

    if (records.length < 2) throw new Error("Catalog CSV must include a header and at least one product row");
    const [headers, ...rows] = records;
    return rows.map((values, rowIndex) => {
        if (values.length !== headers.length) {
            throw new Error(`Catalog CSV row ${rowIndex + 2} has ${values.length} fields; expected ${headers.length}`);
        }
        return Object.fromEntries(headers.map((header, index) => [header, values[index].trim()]));
    });
};

const differenceHash = async (filePath) => {
    const { data } = await sharp(filePath)
        .resize(9, 8, { fit: "fill" })
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
    let hash = 0n;
    let bit = 0n;
    for (let y = 0; y < 8; y += 1) {
        for (let x = 0; x < 8; x += 1) {
            if (data[y * 9 + x] > data[y * 9 + x + 1]) hash |= 1n << bit;
            bit += 1n;
        }
    }
    return hash;
};

const hammingDistance = (left, right) => {
    let difference = left ^ right;
    let count = 0;
    while (difference) {
        count += Number(difference & 1n);
        difference >>= 1n;
    }
    return count;
};

const parseSizes = (value) => value
    ? value.split(/[;|]/).map((size) => size.trim()).filter(Boolean)
    : [];

const readCatalogRows = async () => {
    const rows = parseCsv(await readFile(csvPath, "utf8"));
    const expectedColumns = [
        "Product ID", "Image Filename", "Product Name", "Description", "Category",
        "Subcategory", "Price", "Sizes", "Stock", "Bestseller",
    ];
    const headers = Object.keys(rows[0] || {});
    if (expectedColumns.some((header, index) => headers[index] !== header) || headers.length !== expectedColumns.length) {
        throw new Error(`Catalog CSV must have these columns in order: ${expectedColumns.join(", ")}`);
    }

    const ids = new Set();
    const primaryImages = new Set();
    for (const [index, row] of rows.entries()) {
        if (!/^asset:p_img\d+$/.test(row["Product ID"]) || ids.has(row["Product ID"])) {
            throw new Error(`Catalog CSV row ${index + 2} needs a non-empty, unique Product ID`);
        }
        ids.add(row["Product ID"]);
        const imageNames = row["Image Filename"].split(";").map((name) => name.trim()).filter(Boolean);
        if (imageNames.length === 0 || imageNames.length > 4 ||
            new Set(imageNames).size !== imageNames.length ||
            imageNames.some((name) => !productImagePattern.test(name))) {
            throw new Error(`Catalog CSV row ${index + 2} must reference one to four unique product image filenames`);
        }
        const primary = imageNames[0];
        if (primaryImages.has(primary)) throw new Error(`Catalog CSV includes duplicate primary image ${primary}`);
        primaryImages.add(primary);
        if (row.Category && !validCategories.has(row.Category)) {
            throw new Error(`Catalog CSV row ${index + 2} has an unsupported Category`);
        }
        if (row.Subcategory && !validSubcategories.has(row.Subcategory)) {
            throw new Error(`Catalog CSV row ${index + 2} has an unsupported Subcategory`);
        }
        for (const imageName of imageNames) {
            if (!(await fileExists(path.join(assetsRoot, imageName)))) {
                throw new Error(`Catalog CSV row ${index + 2} references missing image ${imageName}`);
            }
        }
    }
    return rows;
};

const fileExists = async (filePath) => {
    try {
        await readFile(filePath);
        return true;
    } catch (error) {
        if (error.code === "ENOENT") return false;
        throw error;
    }
};

const main = async () => {
    const files = (await readdir(assetsRoot, { withFileTypes: true }))
        .filter((entry) => entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase()))
        .map((entry) => entry.name)
        .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
    const rows = await readCatalogRows();
    const exactGroups = new Map();
    const imageRecords = [];

    for (const filename of files) {
        const filePath = path.join(assetsRoot, filename);
        const [contents, metadata] = await Promise.all([
            readFile(filePath),
            sharp(filePath).metadata(),
        ]);
        const sha256 = createHash("sha256").update(contents).digest("hex");
        const image = {
            filename,
            sha256,
            width: metadata.width,
            height: metadata.height,
            format: metadata.format,
            productPhoto: productImagePattern.test(filename),
            visualGroup: "",
        };
        imageRecords.push(image);
        if (!exactGroups.has(sha256)) exactGroups.set(sha256, []);
        exactGroups.get(sha256).push(filename);
    }

    const primaryImageNames = new Set(rows.map((row) => row["Image Filename"].split(";")[0].trim()));
    const duplicateGroups = [...exactGroups.values()]
        .filter((group) => group.length > 1)
        .map((filenames) => ({
            canonical: filenames.find((filename) => primaryImageNames.has(filename)) || filenames[0],
            filenames,
        }));
    const productImageRecords = imageRecords.filter((image) => image.productPhoto);
    const productOwnerByHash = new Map();
    const imageByFilename = new Map(productImageRecords.map((image) => [image.filename, image]));
    for (const row of rows) {
        const productId = row["Product ID"];
        const imageNames = row["Image Filename"].split(";").map((name) => name.trim()).filter(Boolean);
        for (const filename of imageNames) {
            const image = imageByFilename.get(filename);
            if (!image) throw new Error(`Catalog product ${productId} references an image that was not scanned: ${filename}`);
            const previousOwner = productOwnerByHash.get(image.sha256);
            if (previousOwner && previousOwner !== productId) {
                throw new Error(`Catalog products ${previousOwner} and ${productId} use the same exact image content`);
            }
            productOwnerByHash.set(image.sha256, productId);
        }
    }
    const hashes = await Promise.all(productImageRecords.map(async (image) => ({
        filename: image.filename,
        hash: await differenceHash(path.join(assetsRoot, image.filename)),
    })));
    const galleryFileNames = new Set([...galleryGroups.values()].flat());
    const nearDuplicatePairs = [];
    for (let left = 0; left < hashes.length; left += 1) {
        for (let right = left + 1; right < hashes.length; right += 1) {
            const first = hashes[left];
            const second = hashes[right];
            if (hammingDistance(first.hash, second.hash) > 12) continue;
            const isGalleryPair = galleryFileNames.has(first.filename) && galleryFileNames.has(second.filename);
            const areExact = imageRecords.some((image) => image.filename === first.filename) &&
                imageRecords.find((image) => image.filename === first.filename)?.sha256 ===
                imageRecords.find((image) => image.filename === second.filename)?.sha256;
            if (!areExact && !isGalleryPair) {
                nearDuplicatePairs.push({
                    images: [first.filename, second.filename],
                    differenceHashDistance: hammingDistance(first.hash, second.hash),
                    review: "Visual similarity candidate only; do not merge without confirming the same product.",
                });
            }
        }
    }

    const duplicateByFilename = new Map();
    for (const group of duplicateGroups) {
        for (const filename of group.filenames) duplicateByFilename.set(filename, group.canonical);
    }
    const rowByImage = new Map();
    for (const row of rows) {
        const groupFiles = galleryGroups.get(row["Product ID"]) ||
            row["Image Filename"].split(";").map((name) => name.trim()).filter(Boolean);
        for (const filename of groupFiles) rowByImage.set(filename, row);
    }
    for (const image of imageRecords) {
        const canonical = duplicateByFilename.get(image.filename) || image.filename;
        const product = rowByImage.get(image.filename) || rowByImage.get(canonical);
        const galleryEntry = [...galleryGroups.entries()].find(([, filenames]) => filenames.includes(image.filename));
        const isExactDuplicate = canonical !== image.filename;
        image.visualGroup = product?.["Product ID"] || galleryEntry?.[0] || "";
        image.category = product?.Category || "";
        image.subCategory = product?.Subcategory || "";
        image.visualDescription = product
            ? visualDescriptions.get(product["Image Filename"].split(";")[0].trim()) || ""
            : "";
        image.assetType = image.productPhoto
            ? isExactDuplicate
                ? "exact-duplicate"
                : image.visualGroup && image.filename !== (product?.["Image Filename"].split(";")[0].trim())
                    ? "product-gallery-view"
                    : "product-photo"
            : /^(hero|fashion-hero|about_img|contact_img)/i.test(image.filename)
                ? "editorial"
                : /^(razorpay|stripe)_logo/i.test(image.filename)
                    ? "payment-logo"
                    : /^(logo|.*_icon|support_img|quality_img|star_.*)/i.test(image.filename)
                        ? "interface-or-brand"
                        : "other";
    }

    const previewProducts = rows.map((row) => {
        const filenames = row["Image Filename"].split(";").map((name) => name.trim()).filter(Boolean);
        const productId = row["Product ID"];
        const groups = galleryGroups.get(productId) || filenames;
        const imagePaths = [...new Set(groups.map((filename) => {
            const canonical = duplicateByFilename.get(filename) || filename;
            return `/products/${canonical}`;
        }))];
        const price = row.Price ? Number(row.Price) : null;
        const stock = row.Stock ? Number(row.Stock) : null;
        const sizes = parseSizes(row.Sizes);
        const bestseller = row.Bestseller ? row.Bestseller.toLowerCase() : "";
        if (row.Price && (!Number.isFinite(price) || price <= 0 ||
            !Number.isSafeInteger(Math.round(price * 100)) ||
            Math.abs(price * 100 - Math.round(price * 100)) > 1e-8)) {
            throw new Error(`Catalog product ${productId} has an invalid price`);
        }
        if (row.Stock && (!Number.isSafeInteger(stock) || stock < 0)) {
            throw new Error(`Catalog product ${productId} has invalid stock; use a non-negative whole number`);
        }
        if (sizes.some((size) => !validSizes.has(size)) || new Set(sizes).size !== sizes.length) {
            throw new Error(`Catalog product ${productId} has invalid or duplicate sizes`);
        }
        if (bestseller && !["true", "false"].includes(bestseller)) {
            throw new Error(`Catalog product ${productId} Bestseller must be true or false`);
        }
        if (row["Product Name"].length > 200 || row.Description.length > 5000) {
            throw new Error(`Catalog product ${productId} exceeds the product name or description length limit`);
        }
        const readyForImport = Boolean(
            row["Product Name"] &&
            row.Description &&
            validCategories.has(row.Category) &&
            validSubcategories.has(row.Subcategory) &&
            Number.isFinite(price) && price > 0 &&
            sizes.length > 0 &&
            Number.isSafeInteger(stock) && stock >= 0 &&
            ["true", "false"].includes(bestseller)
        );
        return {
            catalogId: productId,
            name: row["Product Name"],
            description: row.Description,
            category: row.Category || null,
            subCategory: row.Subcategory || null,
            price,
            sizes,
            stock,
            bestseller: ["true", "false"].includes(bestseller) ? bestseller === "true" : null,
            image: imagePaths,
            imageFiles: filenames,
            visualDescription: visualDescriptions.get(filenames[0]) || "",
            reviewStatus: readyForImport ? "ready" : "pending_review",
        };
    });
    const catalogAssets = previewProducts.flatMap((product) =>
        product.imageFiles.map((filename) => ({
            catalogId: product.catalogId,
            filename,
            image: `/products/${duplicateByFilename.get(filename) || filename}`,
            name: product.name,
            description: product.description,
            category: product.category,
            subCategory: product.subCategory,
        }))
    );

    await mkdir(backendDataRoot, { recursive: true });
    await mkdir(adminDataRoot, { recursive: true });
    await mkdir(publicProductsRoot, { recursive: true });
    const copied = new Set();
    for (const product of previewProducts) {
        for (const filename of product.imageFiles) {
            const canonical = duplicateByFilename.get(filename) || filename;
            if (copied.has(canonical)) continue;
            copied.add(canonical);
            await copyFile(path.join(assetsRoot, canonical), path.join(publicProductsRoot, canonical));
        }
    }

    const scanReport = {
        generatedAt: new Date().toISOString(),
        source: "Frontend/src/assets",
        imageCount: imageRecords.length,
        productImageFileCount: productImageRecords.length,
        exactDuplicateGroups: duplicateGroups,
        exactDuplicateFileCount: duplicateGroups.reduce((total, group) => total + group.filenames.length - 1, 0),
        nearDuplicateCandidates: nearDuplicatePairs,
        galleryGroups: Object.fromEntries(galleryGroups),
        ignoredImageFiles: imageRecords.filter((image) => !image.productPhoto).map((image) => image.filename),
        images: imageRecords,
    };
    const preview = {
        generatedAt: scanReport.generatedAt,
        source: "Frontend/src/assets/PRODUCT_CATALOG_TEMPLATE.csv",
        scannedImageCount: imageRecords.length,
        exactDuplicateGroupCount: duplicateGroups.length,
        nearDuplicateCandidateCount: nearDuplicatePairs.length,
        uniqueProductCount: previewProducts.length,
        importReadyCount: previewProducts.filter((product) => product.reviewStatus === "ready").length,
        pendingReviewCount: previewProducts.filter((product) => product.reviewStatus !== "ready").length,
        products: previewProducts,
    };

    await Promise.all([
        writeFile(path.join(backendDataRoot, "asset-scan-report.json"), `${JSON.stringify(scanReport, null, 2)}\n`),
        writeFile(path.join(backendDataRoot, "product-catalog-preview.json"), `${JSON.stringify(preview, null, 2)}\n`),
        writeFile(path.join(publicProductsRoot, "catalog.json"), `${JSON.stringify(catalogAssets, null, 2)}\n`),
        writeFile(path.join(adminDataRoot, "catalogAssets.json"), `${JSON.stringify(catalogAssets, null, 2)}\n`),
    ]);

    console.log(JSON.stringify({
        scannedImageCount: imageRecords.length,
        productImageFileCount: productImageRecords.length,
        exactDuplicateGroups: duplicateGroups.length,
        exactDuplicateFiles: scanReport.exactDuplicateFileCount,
        nearDuplicateCandidates: nearDuplicatePairs.length,
        catalogProducts: previewProducts.length,
        importReady: preview.importReadyCount,
        pendingReview: preview.pendingReviewCount,
        copiedStableProductImages: copied.size,
    }, null, 2));
};

main().catch((error) => {
    console.error("Product catalog preparation failed:", error.message);
    process.exitCode = 1;
});
