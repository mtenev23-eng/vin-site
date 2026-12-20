function isExcludedMercedesVehicle(model, vehicleType) {
    const value = String(model ?? "")
        .trim()
        .toUpperCase();

    const type = String(vehicleType ?? "")
        .trim()
        .toUpperCase();

    if ([
        "MOTORCYCLE",
        "BUS",
        "TRUCK",
        "MEDIUM DUTY/BOX TRUCKS",
        "RECREATIONAL VEHICLE (RV)",
        "VAN"
    ].includes(type)) {
        return true;
    }

    return /^(E?SPRINTER|METRIS|VITO|VIANO|V-CLASS|UNIMOG|ACTROS|ATEGO|AXOR|CITAN|ECITAN|AGRICULTURE)\b/
        .test(value);
}

function normalizeMercedesModel(model, vehicleType) {
    if (isExcludedMercedesVehicle(model, vehicleType)) {
        return null;
    }

    let value = String(model ?? "")
        .trim()
        .toUpperCase()
        .replace(/\s+/g, " ");

    if (!value) return null;

    // Maybach and dedicated AMG models.
    if (/\bMAYBACH\b/.test(value)) return "Maybach";
    if (/^SLS\b/.test(value)) return "SLS AMG";
    if (/^(AMG[- ]+)?GT\b/.test(value)) return "AMG GT";

    // Remove AMG prefix.
    value = value.replace(/^AMG[- ]+/, "");

    // Electric Mercedes-Benz models.
    const electric = value.match(/^(EQ[ABCES])(?=$|[\s-]|\d)/);
    if (electric) return electric[1];

    // SUVs, coupes and roadsters.
    const family = value.match(
        /^(GLA|GLB|GLC|GLE|GLS|GLK|CLA|CLE|CLS|CLK|SLK|SLC|ML|GL|CL|SL)(?=$|[\s-]|\d)/
    );

    if (family) return family[1];

    // Historical M-Class naming.
    if (/^M[- ]CLASS\b/.test(value)) return "ML";

    // Standard passenger vehicle classes.
    const standard = value.match(
        /^([ABCESGR])(?=$|[\s-]|\d)/
    );

    if (standard) {
        return `${standard[1]}-Class`;
    }

    // Explicit classic roadster designations.
    const roadster = value.match(/^\d{3}\s*(SLC|SL)$/);

    if (roadster) return roadster[1];

    // Do not guess ambiguous or unsupported models.
    return null;
}

module.exports = {
    isExcludedMercedesVehicle,
    normalizeMercedesModel
};
