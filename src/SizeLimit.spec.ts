import SizeLimit from "./SizeLimit";

describe("SizeLimit", () => {
  test("should parse size-limit output", () => {
    const limit = new SizeLimit();
    const output = JSON.stringify([
      {
        name: "dist/index.js",
        passed: true,
        size: "110894",
        running: "0.10210999999999999",
        loading: "2.1658984375"
      }
    ]);

    expect(limit.parseResults(output)).toEqual({
      "dist/index.js": {
        name: "dist/index.js",
        loading: 2.1658984375,
        running: 0.10210999999999999,
        size: 110894,
        total: 2.2680084375000003
      }
    });
  });

  test("should parse size-limit without times output", () => {
    const limit = new SizeLimit();
    const output = JSON.stringify([
      {
        name: "dist/index.js",
        passed: true,
        size: "110894"
      }
    ]);

    expect(limit.parseResults(output)).toEqual({
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    });
  });

  test("should format size-limit results", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894,
        running: 0.10210999999999999,
        loading: 2.1658984375,
        total: 2.2680084375000003
      }
    };
    const current = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 100894,
        running: 0.20210999999999999,
        loading: 2.5658984375,
        total: 2.7680084375000003
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      SizeLimit.TIME_RESULTS_HEADER,
      [
        "dist/index.js",
        "98.53 KB (-9.02% 🔽)",
        "2.6 s (+18.47% 🔺)",
        "203 ms (+97.94% 🔺)",
        "2.8 s"
      ]
    ]);
  });

  test("should format size-limit without times results", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    };
    const current = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 100894
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      SizeLimit.SIZE_RESULTS_HEADER,
      ["dist/index.js", "98.53 KB (-9.02% 🔽)"]
    ]);
  });

  test("should format size-limit with new section", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    };
    const current = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 100894
      },
      "dist/new.js": {
        name: "dist/new.js",
        size: 100894
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      SizeLimit.SIZE_RESULTS_HEADER,
      ["dist/index.js", "98.53 KB (-9.02% 🔽)"],
      ["dist/new.js", "98.53 KB (+100% 🔺)"]
    ]);
  });

  test("should format size-limit with deleted section", () => {
    const limit = new SizeLimit();
    const base = {
      "dist/index.js": {
        name: "dist/index.js",
        size: 110894
      }
    };
    const current = {
      "dist/new.js": {
        name: "dist/new.js",
        size: 100894
      }
    };

    expect(limit.formatResults(base, current)).toEqual([
      SizeLimit.SIZE_RESULTS_HEADER,
      ["dist/index.js", "0 B (-100% 🔽)"],
      ["dist/new.js", "98.53 KB (+100% 🔺)"]
    ]);
  });

  test("should keep the current order and put deleted rows first", () => {
    const limit = new SizeLimit();
    const base = {
      total: { name: "total", size: 1024 },
      old: { name: "old", size: 1024 }
    };
    const current = {
      new: { name: "new", size: 1024 },
      total: { name: "total", size: 1024 }
    };

    expect(limit.formatResults(base, current)).toEqual([
      SizeLimit.SIZE_RESULTS_HEADER,
      ["old", "0 B (-100% 🔽)"],
      ["new", "1 KB (+100% 🔺)"],
      ["total", "1 KB (0%)"]
    ]);
  });

  test("should make one table for each group", () => {
    const limit = new SizeLimit();
    const base = {
      "Removed / main": { name: "Removed / main", size: 1024 },
      "App / main": { name: "App / main", size: 1024 }
    };
    const current = {
      "App / main": { name: "App / main", size: 2048 },
      "Site / a / b": { name: "Site / a / b", size: 1024 },
      "dist/index.js": { name: "dist/index.js", size: 1024 }
    };
    const header = SizeLimit.SIZE_RESULTS_HEADER;

    expect(limit.formatTables(base, current)).toEqual([
      { title: "App", rows: [header, ["main", "2 KB (+100% 🔺)"]] },
      { title: "Site", rows: [header, ["a / b", "1 KB (+100% 🔺)"]] },
      { title: "", rows: [header, ["dist/index.js", "1 KB (+100% 🔺)"]] },
      { title: "Removed", rows: [header, ["main", "0 B (-100% 🔽)"]] }
    ]);
  });
});
