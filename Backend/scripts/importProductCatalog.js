import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import connectDB from "../config/mongodb.js";
import productModel from "../models/productModel.js";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const previewPath = path.join(backendRoot, "data", "product-catalog-preview.json");
const backupRoot = path.join(backendRoot, "backups");
const applyRequested = process.argv.includes("--apply");
const readPreview = async () => JSON.parse(await readFile(previewPath, "utf8"));
const { EJSON } = mongoose.mongo.BSON;

const main = async () => {
    const preview = await readPreview();
    const readyProducts = preview.products.filter((product) => product.reviewStatus === "ready");
    let existingCount = 0;
    let knownCatalogIds = new Set();
    await connectDB();
    try {
        existingCount = await productModel.countDocuments({});
        if (readyProducts.length > 0) {
            knownCatalogIds = new Set((await productModel.find({
                catalogId: { $in: readyProducts.map((product) => product.catalogId) },
            }).select("catalogId").lean()).map((product) => product.catalogId));
        }
    } finally {
        await mongoose.disconnect();
    }
    const wouldInsert = readyProducts.filter((product) => !knownCatalogIds.has(product.catalogId)).length;

    console.log(JSON.stringify({
        mode: applyRequested ? "approval-required import" : "read-only preview",
        generatedAt: preview.generatedAt,
        catalogProducts: preview.uniqueProductCount,
        readyForImport: readyProducts.length,
        pendingReview: preview.pendingReviewCount,
        existingProductCount: existingCount,
        alreadyImported: readyProducts.length - wouldInsert,
        wouldInsert,
        existingRecordsWillBePreserved: true,
        backupBeforeWrite: "Backend/backups/products-<timestamp>.ejson",
    }, null, 2));

    if (wouldInsert === 0) {
        console.log("Nothing is eligible to import. Complete the missing catalog fields and rerun the preparation script.");
        return;
    }
    if (!applyRequested) {
        console.log("No database changes were made. Add --apply only after reviewing the preview and approving the import.");
        return;
    }
    if (!stdin.isTTY) throw new Error("Import requires an interactive terminal so the explicit confirmation can be collected.");

    const prompt = readline.createInterface({ input: stdin, output: stdout });
    let confirmation;
    try {
        confirmation = await prompt.question(`Type IMPORT ${wouldInsert} PRODUCTS to back up and import: `);
    } finally {
        prompt.close();
    }
    if (confirmation !== `IMPORT ${wouldInsert} PRODUCTS`) {
        console.log("Confirmation did not match. No database changes were made.");
        return;
    }

    await connectDB();
    try {
        const existingCount = await productModel.countDocuments({});
        const productsToBackUp = await productModel.find({}).lean();
        await mkdir(backupRoot, { recursive: true });
        const backupPath = path.join(backupRoot, `products-${new Date().toISOString().replaceAll(":", "-")}.ejson`);
        await writeFile(backupPath, `${EJSON.stringify({
            collection: productModel.collection.name,
            backedUpAt: new Date().toISOString(),
            documentCount: existingCount,
            documents: productsToBackUp,
        }, null, 2)}\n`, { flag: "wx" });

        const catalogIdsBeforeWrite = new Set((await productModel.find({
            catalogId: { $in: readyProducts.map((product) => product.catalogId) },
        }).select("catalogId").lean()).map((product) => product.catalogId));
        const productsToImport = readyProducts.filter((product) => !catalogIdsBeforeWrite.has(product.catalogId));
        const operations = productsToImport.map((product) => ({
            updateOne: {
                filter: { catalogId: product.catalogId },
                update: {
                    $setOnInsert: {
                        catalogId: product.catalogId,
                        name: product.name,
                        description: product.description,
                        category: product.category,
                        subCategory: product.subCategory,
                        price: product.price,
                        sizes: product.sizes,
                        stock: product.stock,
                        bestseller: product.bestseller,
                        image: product.image,
                        date: Date.now(),
                    },
                },
                upsert: true,
            },
        }));
        const result = operations.length
            ? await productModel.bulkWrite(operations, { ordered: true })
            : { upsertedCount: 0 };
        const afterCount = await productModel.countDocuments({});
        console.log(JSON.stringify({
            backupPath: path.relative(projectRoot, backupPath),
            countBefore: existingCount,
            imported: result.upsertedCount,
            alreadyImported: readyProducts.length - result.upsertedCount,
            countAfter: afterCount,
            existingRecordsPreserved: afterCount === existingCount + result.upsertedCount,
        }, null, 2));
    } finally {
        await mongoose.disconnect();
    }
};

const projectRoot = path.resolve(backendRoot, "..");
main().catch(async (error) => {
    console.error("Catalog import failed:", error.message);
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    process.exitCode = 1;
});
