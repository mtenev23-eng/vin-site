
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const zlib = require("node:zlib");
const { spawnSync } = require("node:child_process");
const { createClient } = require("@supabase/supabase-js");

const FEED_ID = 52;
const MAX_CHECK_GAP_MS = 15 * 60 * 1000;

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    }
);

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

function getFeedUrl(generationId = null) {
    const value = process.env.APIBARA_FEED_URL;

    if (!value) {
        throw new Error("Missing APIBARA_FEED_URL");
    }

    const parsed = new URL(value);

    const match = parsed.pathname.match(
        /\/data-feeds\/([^/]+)/
    );

    if (
        parsed.origin !== "https://apibara.tech" ||
        !match
    ) {
        throw new Error("Unexpected feed URL format");
    }

    if (generationId === null) {
        return value;
    }

    return (
        `https://apibara.tech/data-feeds/${match[1]}` +
        `/generations/${generationId}/download`
    );
}

async function getState() {
    const { data, error } = await supabase
        .from("apibara_sync_state")
        .select("*")
        .eq("feed_id", FEED_ID)
        .single();

    if (error || !data) {
        throw new Error("Unable to read synchronization state");
    }

    return data;
}

async function updateState(state, values) {
    let query = supabase
        .from("apibara_sync_state")
        .update(values)
        .eq("feed_id", FEED_ID)
        .eq(
            "last_generation_id",
            state.last_generation_id
        );

    if (state.pending_generation_id == null) {
        query = query.is("pending_generation_id", null);
    } else {
        query = query.eq(
            "pending_generation_id",
            state.pending_generation_id
        );
    }

    const { data, error } = await query
        .select("*")
        .single();

    if (error || !data) {
        throw new Error("Unable to update synchronization checkpoint");
    }

    return data;
}

async function downloadGeneration(requestedId = null) {
    let response;
    let buffer;

    try {
        response = await fetch(
            getFeedUrl(requestedId),
            {
                signal: AbortSignal.timeout(60000)
            }
        );
    } catch {
        throw new Error("Apibara download connection failed");
    }

    if (!response.ok) {
        throw new Error(`Apibara HTTP ${response.status}`);
    }

    const disposition =
        response.headers.get("content-disposition") || "";

    const match = disposition.match(
        /apibara-feed-52-(\d+)\.jsonl\.gz/
    );

    if (!match) {
        throw new Error("Unable to identify feed generation");
    }

    const generationId = Number(match[1]);

    if (
        !Number.isSafeInteger(generationId) ||
        generationId <= 0 ||
        (
            requestedId !== null &&
            generationId !== requestedId
        )
    ) {
        throw new Error("Unexpected generation identifier");
    }

    try {
        buffer = Buffer.from(
            await response.arrayBuffer()
        );

        zlib.gunzipSync(buffer);

    } catch {
        throw new Error("Invalid or incomplete gzip download");
    }

    return {
        generationId,
        buffer,
        observedAt: new Date().toISOString()
    };
}

function getRecoveryIds() {
    const value =
        process.env.APIBARA_RECOVERY_GENERATIONS || "";

    if (!value.trim()) return [];

    const ids = value.split(",").map(item => {
        const cleaned = item.trim();

        if (!/^[1-9]\d*$/.test(cleaned)) {
            throw new Error("Invalid recovery generation list");
        }

        return Number(cleaned);
    });

    if (ids.some(id => !Number.isSafeInteger(id))) {
        throw new Error("Invalid recovery generation ID");
    }

    for (let i = 1; i < ids.length; i++) {
        if (ids[i] <= ids[i - 1]) {
            throw new Error(
                "Recovery IDs must be unique and chronological"
            );
        }
    }

    return ids;
}

async function importGeneration(generation) {
    const directory = fs.mkdtempSync(
        path.join(os.tmpdir(), "apibara-sync-")
    );

    try {
        const filename = path.join(
            directory,
            `apibara-feed-${FEED_ID}-${generation.generationId}.jsonl.gz`
        );

        fs.writeFileSync(
            filename,
            generation.buffer
        );

        const importer = path.join(
            __dirname,
            "importApibaraFeed.cjs"
        );

        const result = spawnSync(
            process.execPath,
            [importer, filename, "--import"],
            {
                env: process.env,
                stdio: "inherit",
                timeout: 15 * 60 * 1000
            }
        );

        if (result.status !== 0 || result.error) {
            throw new Error(
                `Import failed for generation ${generation.generationId}`
            );
        }

    } finally {
        fs.rmSync(directory, {
            recursive: true,
            force: true
        });
    }
}

async function main() {
    let state = await getState();

    console.log("\n=== APIBARA AUTOMATIC SYNC ===");

    console.log(
        "Last imported generation:",
        state.last_generation_id
    );

    async function processGeneration(generation, isLatest) {
        const id = generation.generationId;

        if (id <= Number(state.last_generation_id)) {
            return;
        }

        if (state.pending_generation_id == null) {
            state = await updateState(state, {
                pending_generation_id: id,
                pending_generation_observed_at:
                    generation.observedAt,
                last_checked_at: isLatest
                    ? generation.observedAt
                    : null,
                last_error: null
            });

        } else if (
            Number(state.pending_generation_id) !== id
        ) {
            throw new Error(
                "A different generation is already pending"
            );
        }

        console.log("Importing generation:", id);

        await importGeneration(generation);

        state = await updateState(state, {
            last_generation_id: id,
            last_generation_at:
                state.pending_generation_observed_at ||
                generation.observedAt,
            last_success_at: new Date().toISOString(),
            pending_generation_id: null,
            pending_generation_observed_at: null,
            last_error: null
        });

        console.log(
            `Generation ${id} successfully synchronized`
        );
    }

    try {
        const recoveryIds = getRecoveryIds();

        // Always finish an interrupted import first.
        if (state.pending_generation_id != null) {
            const pendingId = Number(
                state.pending_generation_id
            );

            console.log(
                "Recovering pending generation:",
                pendingId
            );

            const pending = await downloadGeneration(
                pendingId
            );

            await processGeneration(pending, false);
        }

        // Process explicitly supplied historical generations.
        for (const id of recoveryIds) {
            if (id <= Number(state.last_generation_id)) {
                continue;
            }

            console.log(
                "Recovering historical generation:",
                id
            );

            const generation = await downloadGeneration(id);

            await processGeneration(generation, false);

            await sleep(30000);
        }

        // Check the permanent latest feed URL.
        const latest = await downloadGeneration();

        const previousId = Number(
            state.last_generation_id
        );

        console.log(
            "Latest available generation:",
            latest.generationId
        );

        if (latest.generationId < previousId) {
            throw new Error(
                "Provider returned an older generation"
            );
        }

        if (latest.generationId === previousId) {
            state = await updateState(state, {
                last_checked_at: latest.observedAt,
                last_error: null
            });

            console.log(
                "Already synchronized. No import needed."
            );

            return;
        }

        const lastCheckedAt = state.last_checked_at
            ? Date.parse(state.last_checked_at)
            : NaN;

        const checkGap =
            Date.parse(latest.observedAt) - lastCheckedAt;

        if (
            !Number.isFinite(checkGap) ||
            checkGap < 0 ||
            checkGap > MAX_CHECK_GAP_MS
        ) {
            throw new Error(
                `Potential synchronization gap: ` +
                `${previousId} -> ${latest.generationId}. ` +
                `Historical recovery required.`
            );
        }

        await processGeneration(latest, true);

    } catch (error) {
        const message = String(error.message)
            .slice(0, 1000);

        console.error(
            "Synchronization failed:",
            message
        );

        try {
            await updateState(state, {
                last_error: message
            });
        } catch {
            console.error(
                "Could not record synchronization error"
            );
        }

        process.exitCode = 1;
    }
}

main().catch(() => {
    console.error("Synchronization service failed");
    process.exitCode = 1;
});
