const {
    isExcludedMercedesVehicle,
    normalizeMercedesModel
} = require("./mercedesModels.cjs");

const SUPPORTED_MAKES = ["BMW", "MERCEDES-BENZ"];

function normalizeMake(make) {
    return String(make ?? "").trim().toUpperCase();
}

function isExcludedVehicle(make, model, vehicleType) {
    switch (normalizeMake(make)) {
        case "BMW":
            return isExcludedBmwVehicle(model, vehicleType);
        case "MERCEDES-BENZ":
            return isExcludedMercedesVehicle(model, vehicleType);
        default:
            return true;
    }
}

function normalizeVehicleModel(make, model, vehicleType) {
    switch (normalizeMake(make)) {
        case "BMW":
            return normalizeBmwModel(model, vehicleType);
        case "MERCEDES-BENZ":
            return normalizeMercedesModel(model, vehicleType);
        default:
            return null;
    }
}
const fs = require("node:fs");
const zlib = require("node:zlib");
const readline = require("node:readline");
const crypto = require("node:crypto");
const path = require("node:path");
function isExcludedBmwVehicle(model, vehicleType) {
    const type = String(vehicleType ?? "")
        .trim()
        .toUpperCase();

    const value = String(model ?? "")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, "");

    if (["MOTORCYCLE", "BUS"].includes(type)) {
        return true;
    }

    // BMW motorcycle model families
    return /^(S1000|M1000|R\d{2,4}|RNINET|K\d{3,4}|F\d{3,4}|G\d{3,4})/
        .test(value);
}
function normalizeBmwModel(model, vehicleType) {
    const value = String(model ?? "")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, " ");

    const type = String(vehicleType ?? "")
        .trim()
        .toUpperCase();

    if (isExcludedBmwVehicle(model, vehicleType)) {
    return null;
}

    if (!value) return null;

    // Electric BMW models
    const electric = value.match(/^I([34578X])\b/);

    if (electric) {
        return `i${electric[1]}`;
    }

    // BMW XM
    if (/^XM\b/.test(value)) {
        return "XM";
    }

    // BMW SUVs
    const suv = value.match(/^X([1-7])\b/);

    if (suv) {
        return `X${suv[1]}`;
    }

    // BMW Z models
    const roadster = value.match(/^Z([1348])\b/);

    if (roadster) {
        return `Z${roadster[1]}`;
    }

    // Dedicated BMW M models
    const fullM = value.match(/^M([2-8])\b/);

    if (fullM) {
        return `M${fullM[1]}`;
    }

    // ALPINA models
    const alpina = value.match(/^ALPINA B([3-8])\b/);

    if (alpina) {
        return `${alpina[1]} Series`;
    }

    // ActiveHybrid models
    const hybrid = value.match(/^ACTIVEHYBRID ([357])\b/);

    if (hybrid) {
        return `${hybrid[1]} Series`;
    }

    // Explicit series names
    const series = value.match(/^([1-8])\s*SERIES\b/);

    if (series) {
        return `${series[1]} Series`;
    }

    // Historical European model names
    const european = value.match(/^([1-8])ER\b/);

    if (european) {
        return `${european[1]} Series`;
    }

    // Standard and M Performance models
    const standard = value.match(/^M?([1-8])\d{2}(?!\d)/);

    if (standard) {
        return `${standard[1]} Series`;
    }

    // Classic BMW models
    if (/^(2002|2500|2800)/.test(value)) {
        return "Classic BMW";
    }

    return null;
}

function mapApibaraRecord(record) {
    const source = String(record.platform ?? "")
        .trim()
        .toUpperCase();

    const auction = record.auction ?? {};
    const pricing = record.pricing ?? {};
    const condition = record.condition ?? {};
    const specs = record.vehicle_specs ?? {};
    const media = record.media ?? {};
    const details = record.details ?? {};

    const imageItems = Array.isArray(media.items)
        ? media.items.filter(item => item?.type === "image")
        : [];

    const imageUrls = [...new Set(
        imageItems
            .map(item => item.large || item.full || item.thumb)
            .filter(url => typeof url === "string" && url.startsWith("https://"))
    )];

    if (imageUrls.length === 0 && Array.isArray(media.thumbs)) {
        imageUrls.push(...new Set(
            media.thumbs.filter(
                url => typeof url === "string" && url.startsWith("https://")
            )
        ));
    }

    const isRemoved = auction.lot_removed === true;
const isFinished = auction.state === "finished";

const resultConfirmed = auction.result_confirmed === true;

const isSold =
    isFinished &&
    resultConfirmed &&
    auction.outcome_status === "Sold";

const reportedSalePrice = pricing.sale_price_usd ?? null;

const salePrice = isSold ? reportedSalePrice : null;

const soldBuyNow =
    isSold && auction.sold_buy_now === true;
    const isActive =
        ["open", "live"].includes(auction.state) &&
        !isRemoved;

    const mileage = record.odometer?.mi ?? null;

    const repairCost =
        source === "IAAI"
            ? details.attributes?.EstRepairCost
            : null;

    return {
        auction_source: source,
        lot_number: String(record.lot_number ?? "").trim(),
        vin: String(record.vin ?? "").trim().toUpperCase(),

        make: String(record.make ?? "").trim().toUpperCase(),
        model: record.model ?? null,
        normalized_model: normalizeVehicleModel(
            record.make,
            record.model,
            record.type
        ),
        trim: source === "IAAI"
            ? details.attributes?.Series ?? null
            : null,
        year: record.year ?? null,

        vehicle_type: record.type ?? null,
        body_type: specs.body_style ?? null,
        exterior_color: specs.exterior_color ?? null,
        engine: specs.engine?.raw ?? null,
        transmission: specs.transmission ?? null,
        drivetrain: specs.drive_type ?? null,
        fuel_type: specs.fuel_type ?? null,

        mileage: mileage,
        mileage_unit: mileage !== null ? "mi" : null,

        primary_damage: condition.primary_damage ?? null,
        secondary_damage: condition.secondary_damage ?? null,
        run_condition: condition.run_condition?.label ?? null,
        keys_present: typeof condition.has_key === "boolean"
            ? condition.has_key
            : null,

        title_document: record.sale_document?.name ?? null,
        seller: record.seller?.name ?? null,

        auction_date: auction.auction_at ?? null,
        auction_status: auction.state ?? null,
        auction_phase: auction.phase ?? null,
        auction_outcome: auction.outcome_status ?? null,
        auction_location: record.location?.display ?? null,
       auction_url: (() => {
    const source = String(record.platform ?? "").toUpperCase();
    const lotNumber = String(record.lot_number ?? "").trim();

    if (source === "COPART" && /^[0-9]+$/.test(lotNumber)) {
        return `https://www.copart.com/lot/${lotNumber}`;
    }

    if (source === "IAAI") {
        const salvageId = [
            record.details?.attributes?.SalvageId,
            record.details?.auction_information?.itemID
        ]
            .map(value => String(value ?? "").trim())
            .find(value => /^[0-9]+$/.test(value));

        if (salvageId) {
            return `https://www.iaai.com/VehicleDetail/${salvageId}~US`;
        }
    }

    return null;
})(),

        current_bid: pricing.current_bid_usd ?? null,
buy_now_price: pricing.buy_now_usd ?? null,
final_bid: null,
sale_price: salePrice,
result_confirmed: resultConfirmed,
sold_buy_now: soldBuyNow,
        estimated_retail_value:
            pricing.estimated_retail_value_usd ?? null,

        estimated_repair_cost:
            repairCost != null &&
            String(repairCost).trim() !== "" &&
            Number.isFinite(Number(repairCost))
                ? Number(repairCost)
                : null,

        currency: "USD",

        image_urls: imageUrls,
        thumbnail_url:
            imageItems[0]?.thumb ?? imageUrls[0] ?? null,

        is_active: isActive,
        is_removed: isRemoved,

        raw_data: record,
        provider_updated_at: record.updated_at ?? null
    };
}

async function importRecords(records) {
    require("@next/env").loadEnvConfig(
        path.resolve(__dirname, "..")
    );

    const { createClient } = require("@supabase/supabase-js");

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;

    if (!url || !key) {
        throw new Error("Missing Supabase server credentials");
    }

    const supabase = createClient(url, key, {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    });

    const sleep = ms =>
        new Promise(resolve => setTimeout(resolve, ms));

    const totals = {
        received: 0,
        inserted: 0,
        updated: 0,
        skipped_stale: 0,
        skipped_unchanged: 0,
        skipped_suppressed: 0,
        equal_timestamp_conflicts: 0
    };

    const batchSize = 25;
    const maxAttempts = 3;
    const batchDelayMs = 1000;

    console.log("\n=== DATABASE IMPORT ===");
    console.log("Selected records:", records.length);

    for (
        let offset = 0;
        offset < records.length;
        offset += batchSize
    ) {
        const batch = records.slice(
            offset,
            offset + batchSize
        );

        const batchNumber =
            Math.floor(offset / batchSize) + 1;

        let acknowledged = false;

        for (
            let attempt = 1;
            attempt <= maxAttempts;
            attempt++
        ) {
            try {
                const { data, error } = await supabase.rpc(
                    "import_apibara_batch",
                    { p_records: batch }
                );

                if (error) {
                    throw new Error(error.message);
                }

                if (
                    !data ||
                    Object.keys(totals).some(k =>
                        !Number.isSafeInteger(data[k]) ||
                        data[k] < 0
                    ) ||
                    data.received !== batch.length ||
                    Object.keys(totals)
                        .filter(k => k !== "received")
                        .reduce((sum, k) => sum + data[k], 0)
                        !== data.received
                ) {
                    throw new Error("Unexpected RPC counters");
                }

                for (const k of Object.keys(totals)) {
                    totals[k] += data[k];
                }

                console.log(
                    `Batch ${batchNumber}:`,
                    JSON.stringify(data)
                );

                acknowledged = true;
                break;

            } catch (error) {
                const message = String(error.message);

                const retryable =
                    /fetch failed|timeout|timed out|connection|502|503|504|522|429/i
                        .test(message);

                if (!retryable || attempt === maxAttempts) {
                    console.error(
                        "Previously acknowledged totals:",
                        JSON.stringify(totals)
                    );

                    throw new Error(
                        `Batch ${batchNumber} failed: ` +
                        message.slice(0, 300)
                    );
                }

                const delay = 15000 * (2 ** (attempt - 1));

                console.warn(
                    `Batch ${batchNumber}, attempt ${attempt} failed. ` +
                    `Retrying in ${delay / 1000} seconds.`
                );

                await sleep(delay);
            }
        }

        if (!acknowledged) {
            throw new Error(
                `Batch ${batchNumber} was not acknowledged`
            );
        }

        if (offset + batchSize < records.length) {
            await sleep(batchDelayMs);
        }
    }

    console.log(
        "Import totals:",
        JSON.stringify(totals, null, 2)
    );
}


async function main() {
    const filePath = process.argv[2];
    const args = process.argv.slice(3);
    const importMode = args.includes("--import");
    const limitArgs = args.filter(arg => arg.startsWith("--limit="));
    if (args.some(arg => arg !== "--import" && !arg.startsWith("--limit=")) ||
        limitArgs.length > 1 || args.filter(arg => arg === "--import").length > 1) {
        throw new Error("Unknown or duplicate command-line option");
    }
    const limit = limitArgs.length ? Number(limitArgs[0].slice(8)) : Infinity;
    if (limitArgs.length && (!importMode || !/^--limit=[1-9]\d*$/.test(limitArgs[0]) ||
        !Number.isSafeInteger(limit))) {
        throw new Error("--limit requires --import and a positive integer");
    }
    const eligibleRecords = [];

    if (!filePath) {
        throw new Error(
            'Usage: node scripts/importApibaraFeed.cjs "path-to-file.jsonl.gz"'
        );
    }

    if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
    }

    const stats = {
        records: 0,
        copart: 0,
        iaai: 0,
        bmw: 0,
        mercedesBenz: 0,
        otherMakes: 0,
        invalidVins: 0,
        invalidLots: 0,
        duplicateLots: 0,
        invalidJson: 0,
        removed: 0,
        states: {},
        phases: {},
        outcomes: {},
        vehicleTypes: {}
    };

    const seenLots = new Set();
    const exportedSources = new Set();
    const inspectedOutcomes = new Set();
    const mappingStats = {
    eligible: 0,
    excluded: 0,
    invalidVin: 0,
    invalidLot: 0,
    unclassified: 0,
    mappingErrors: 0,
    active: 0,
    inactive: 0,
    removed: 0,
    missingImages: 0,
    missingMileage: 0,
    missingAuctionDate: 0,
    missingProviderTimestamp: 0,
    invalidProviderTimestamp: 0,
    invalidAuctionDate: 0,
    invalidMileage: 0,
    invalidPrices: 0,
    withCurrentBid: 0,
    withBuyNow: 0,
withSalePrice: 0,
confirmedResults: 0,
confirmedSales: 0,
confirmedSalesWithoutPrice: 0,
soldViaBuyNow: 0,
invalidSaleAssignments: 0,
invalidBuyNowAssignments: 0,
duplicateImageUrls: 0
};
const modelCounts = {};
const normalizedModelCounts = {};
const unclassifiedModels = {};
let excludedVehicleTypes = 0;
    function increment(group, value) {
        const key = String(value ?? "unknown");
        group[key] = (group[key] || 0) + 1;
    }

    console.log("\n=== APIBARA FEED INSPECTION ===");
    console.log("Mode:", importMode ? "IMPORT" : "DRY RUN");
    console.log("File:", path.basename(filePath));

    const hash = crypto.createHash("sha256");

    for await (const chunk of fs.createReadStream(filePath)) {
        hash.update(chunk);
    }

    console.log("SHA256:", hash.digest("hex"));

    const input = fs.createReadStream(filePath);
    const gunzip = zlib.createGunzip();

    input.on("error", (error) => gunzip.destroy(error));
    input.pipe(gunzip);

    const lines = readline.createInterface({
        input: gunzip,
        crlfDelay: Infinity
    });

    for await (const line of lines) {
        if (!line.trim()) continue;

        let record;

        try {
            record = JSON.parse(line);

            if (
                !record ||
                typeof record !== "object" ||
                Array.isArray(record)
            ) {
                throw new Error("Invalid record");
            }
        } catch {
            stats.invalidJson++;
            continue;
        }

        stats.records++;

        const source = String(
            record.platform ?? ""
        ).toUpperCase();

        const lot = String(
            record.lot_number ?? ""
        ).trim();

        const vin = String(
            record.vin ?? ""
        ).trim().toUpperCase();

        const make = String(
            record.make ?? ""
        ).trim().toUpperCase();
if (
    ["COPART", "IAAI"].includes(source) &&
    !exportedSources.has(source)
) {
    fs.writeFileSync(
        `apibara-sample-${source.toLowerCase()}.json`,
        JSON.stringify(record, null, 2),
        "utf8"
    );
const mapped = mapApibaraRecord(record);

const { raw_data, image_urls, ...preview } = mapped;

console.log(`\n=== MAPPED ${source} RECORD ===`);

console.log(JSON.stringify({
    ...preview,
    image_count: image_urls.length
}, null, 2));
    exportedSources.add(source);
}
        if (source === "COPART") stats.copart++;
        if (source === "IAAI") stats.iaai++;

        if (make === "BMW") {
            stats.bmw++;
        } else if (make === "MERCEDES-BENZ") {
            stats.mercedesBenz++;
        } else {
            stats.otherMakes++;
        }

        if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) {
            stats.invalidVins++;
        }

        if (
            !["COPART", "IAAI"].includes(source) ||
            !/^\d+$/.test(lot)
        ) {
            stats.invalidLots++;
        } else {
            const key = `${source}:${lot}`;

            if (seenLots.has(key)) {
                stats.duplicateLots++;
            }

            seenLots.add(key);
        }

        increment(stats.states, record.auction?.state);
        increment(stats.phases, record.auction?.phase);
        increment(stats.outcomes, record.auction?.outcome_status);
        increment(stats.vehicleTypes, record.type);
increment(modelCounts, record.model);
const normalizedModel = normalizeVehicleModel(
    record.make,
    record.model,
    record.type
);

const vehicleType = String(record.type ?? "")
    .trim()
    .toUpperCase();

if (isExcludedVehicle(record.make, record.model, record.type)) {
    excludedVehicleTypes++;

} else if (normalizedModel) {
    increment(normalizedModelCounts, normalizedModel);
} else {
    increment(unclassifiedModels, record.model);
}
        if (record.auction?.lot_removed === true) {
            stats.removed++;
        }

        const outcome = record.auction?.outcome_status;

if (
    record.auction?.state === "finished" &&
    !inspectedOutcomes.has(`${source}:${outcome}`)
) {
    inspectedOutcomes.add(`${source}:${outcome}`);

    console.log("\n=== COMPLETED AUCTION SAMPLE ===");

    console.log(JSON.stringify({
        source,
        lot,
        title: record.title,
        auction: record.auction,
pricing: record.pricing,
mapped_result: (() => {
    const mapped = mapApibaraRecord(record);

    return {
        current_bid: mapped.current_bid,
        buy_now_price: mapped.buy_now_price,
        final_bid: mapped.final_bid,
        sale_price: mapped.sale_price,
        result_confirmed: mapped.result_confirmed,
        sold_buy_now: mapped.sold_buy_now
    };
})()
    }, null, 2));
}
try {
    const mapped = mapApibaraRecord(record);

    if (isExcludedVehicle(record.make, record.model, record.type)) {
        mappingStats.excluded++;
    } else if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(mapped.vin)) {
        mappingStats.invalidVin++;
    } else if (
        !["COPART", "IAAI"].includes(mapped.auction_source) ||
        !/^\d+$/.test(mapped.lot_number)
    ) {
        mappingStats.invalidLot++;
    } else if (!mapped.normalized_model || !SUPPORTED_MAKES.includes(mapped.make)) {
        mappingStats.unclassified++;
    } else {
        mappingStats.eligible++;
        if (importMode) eligibleRecords.push(mapped);

        if (mapped.is_active) mappingStats.active++;
        else mappingStats.inactive++;

        if (mapped.is_removed) mappingStats.removed++;

        if (!mapped.image_urls.length) {
            mappingStats.missingImages++;
        }

        if (mapped.mileage === null) {
            mappingStats.missingMileage++;
        } else if (
            !Number.isSafeInteger(mapped.mileage) ||
            mapped.mileage < 0
        ) {
            mappingStats.invalidMileage++;
        }

        if (!mapped.auction_date) {
            mappingStats.missingAuctionDate++;
        } else if (!Number.isFinite(Date.parse(mapped.auction_date))) {
            mappingStats.invalidAuctionDate++;
        }

        if (!mapped.provider_updated_at) {
            mappingStats.missingProviderTimestamp++;
        } else if (
            !Number.isFinite(Date.parse(mapped.provider_updated_at))
        ) {
            mappingStats.invalidProviderTimestamp++;
        }

        if (mapped.current_bid !== null) {
            mappingStats.withCurrentBid++;
        }

        if (mapped.buy_now_price !== null) {
            mappingStats.withBuyNow++;
        }
const confirmedSale =
    mapped.auction_status === "finished" &&
    mapped.result_confirmed === true &&
    mapped.auction_outcome === "Sold";

if (mapped.result_confirmed) {
    mappingStats.confirmedResults++;
}

if (confirmedSale) {
    mappingStats.confirmedSales++;

    if (mapped.sale_price === null) {
        mappingStats.confirmedSalesWithoutPrice++;
    }
}

if (mapped.sale_price !== null) {
    mappingStats.withSalePrice++;

    if (!confirmedSale) {
        mappingStats.invalidSaleAssignments++;
    }
}

if (mapped.sold_buy_now) {
    mappingStats.soldViaBuyNow++;

    if (!confirmedSale) {
        mappingStats.invalidBuyNowAssignments++;
    }
}
        const prices = [
    mapped.current_bid,
    mapped.buy_now_price,
    mapped.final_bid,
    mapped.sale_price,
    mapped.estimated_retail_value,
    mapped.estimated_repair_cost
];

        if (prices.some(price =>
            price !== null &&
            (
                typeof price !== "number" ||
                !Number.isFinite(price) ||
                price < 0 ||
                price >= 1e12
            )
        )) {
            mappingStats.invalidPrices++;
        }

        if (
            new Set(mapped.image_urls).size !==
            mapped.image_urls.length
        ) {
            mappingStats.duplicateImageUrls++;
        }
    }
} catch (error) {
    mappingStats.mappingErrors++;

    if (mappingStats.mappingErrors <= 5) {
        console.error(
            "Mapping error:",
            record.lot_number,
            error.message
        );
    }
}
        if (stats.records === 1) {
        
            console.log("\n=== FIRST RECORD ===");

            console.log(JSON.stringify({
                source,
                lot,
                vin,
                title: record.title,
                make,
                model: record.model,
                year: record.year,
                type: record.type,
                auction: record.auction,
                pricing: record.pricing,
                updated_at: record.updated_at
            }, null, 2));
        }
    }

    console.log("\n=== INSPECTION RESULTS ===");
    console.log(JSON.stringify(stats, null, 2));
    console.log("\nUnique auction lots:", seenLots.size);
    console.log("\n=== VEHICLE MODEL DISTRIBUTION ===");

console.table(
    Object.entries(modelCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([model, count]) => ({ model, count }))
);

console.log("Unique model names:", Object.keys(modelCounts).length);
console.log("\n=== NORMALIZED VEHICLE MODELS ===");

console.table(
    Object.entries(normalizedModelCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([model, count]) => ({ model, count }))
);

console.log("\n=== UNCLASSIFIED MODELS ===");

console.table(
    Object.entries(unclassifiedModels)
        .sort((a, b) => b[1] - a[1])
        .map(([model, count]) => ({ model, count }))
);

console.log(
    "Classified vehicles:",
    Object.values(normalizedModelCounts)
        .reduce((a, b) => a + b, 0)
);

console.log(
    "Unclassified vehicles:",
    Object.values(unclassifiedModels)
        .reduce((a, b) => a + b, 0)
);

console.log(
    "Excluded vehicle types:",
    excludedVehicleTypes
);
console.log("\n=== DATABASE MAPPING VALIDATION ===");
console.log(JSON.stringify(mappingStats, null, 2));
    if (importMode) {
        const blockingChecks = {
            invalidJson: stats.invalidJson,
            duplicateLots: stats.duplicateLots,
            mappingErrors: mappingStats.mappingErrors,
            missingProviderTimestamp: mappingStats.missingProviderTimestamp,
            invalidProviderTimestamp: mappingStats.invalidProviderTimestamp,
            invalidAuctionDate: mappingStats.invalidAuctionDate,
            invalidMileage: mappingStats.invalidMileage,
            invalidPrices: mappingStats.invalidPrices,
            invalidSaleAssignments: mappingStats.invalidSaleAssignments,
            invalidBuyNowAssignments: mappingStats.invalidBuyNowAssignments,
            duplicateImageUrls: mappingStats.duplicateImageUrls
        };
        if (Object.values(blockingChecks).some(count => count > 0)) {
            throw new Error(`Import blocked before database writes: ${JSON.stringify(blockingChecks)}`);
        }
        if (!eligibleRecords.length) throw new Error("No eligible records; no database writes");
        const selected = eligibleRecords.slice(0, limit);
        await importRecords(selected);
    } else {
        console.log("Database writes: 0");
    }
    console.log("Inspection completed.\n");

    if (stats.invalidJson > 0) {
        process.exitCode = 1;
    }
}

main().catch((error) => {
    console.error("Inspection failed:", error.message);
    process.exitCode = 1;
});