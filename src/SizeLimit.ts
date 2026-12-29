// @ts-ignore
import bytes from "bytes";

interface IResult {
  name: string;
  size: number;
  running?: number;
  loading?: number;
  total?: number;
}

const EmptyResult = {
  name: "-",
  size: 0,
  running: 0,
  loading: 0,
  total: 0
};

type Results = { [name: string]: IResult };

const GROUP_SEPARATOR = " / ";

class SizeLimit {
  static SIZE_RESULTS_HEADER = ["Path", "Size"];

  static TIME_RESULTS_HEADER = [
    "Path",
    "Size",
    "Loading time (3g)",
    "Running time (snapdragon)",
    "Total time"
  ];

  private formatBytes(size: number): string {
    return bytes.format(size, { unitSeparator: " " });
  }

  private formatTime(seconds: number): string {
    if (seconds >= 1) {
      return `${Math.ceil(seconds * 10) / 10} s`;
    }

    return `${Math.ceil(seconds * 1000)} ms`;
  }

  private formatChange(base: number = 0, current: number = 0): string {
    if (base === 0) {
      return "+100% 🔺";
    }

    const value = ((current - base) / base) * 100;
    const formatted =
      (Math.sign(value) * Math.ceil(Math.abs(value) * 100)) / 100;

    if (value > 0) {
      return `+${formatted}% 🔺`;
    }

    if (value === 0) {
      return `${formatted}%`;
    }

    return `${formatted}% 🔽`;
  }

  private formatLine(value: string, change: string) {
    return `${value} (${change})`;
  }

  private formatSizeResult(
    name: string,
    base: IResult,
    current: IResult
  ): Array<string> {
    return [
      name,
      this.formatLine(
        this.formatBytes(current.size),
        this.formatChange(base.size, current.size)
      )
    ];
  }

  private formatTimeResult(
    name: string,
    base: IResult,
    current: IResult
  ): Array<string> {
    return [
      name,
      this.formatLine(
        this.formatBytes(current.size),
        this.formatChange(base.size, current.size)
      ),
      this.formatLine(
        this.formatTime(current.loading),
        this.formatChange(base.loading, current.loading)
      ),
      this.formatLine(
        this.formatTime(current.running),
        this.formatChange(base.running, current.running)
      ),
      this.formatTime(current.total)
    ];
  }

  parseResults(output: string): { [name: string]: IResult } {
    const results = JSON.parse(output);

    return results.reduce(
      (current: { [name: string]: IResult }, result: any) => {
        let time = {};

        if (result.loading !== undefined && result.running !== undefined) {
          const loading = +result.loading;
          const running = +result.running;

          time = {
            running,
            loading,
            total: loading + running
          };
        }

        return {
          ...current,
          [result.name]: {
            name: result.name,
            size: +result.size,
            ...time
          }
        };
      },
      {}
    );
  }

  formatResults(
    base: { [name: string]: IResult },
    current: { [name: string]: IResult }
  ): Array<Array<string>> {
    // The current results set the order of the rows. The deleted rows go first,
    // so that the last current row, such as a total, stays last.
    const deleted = Object.keys(base).filter(name => !(name in current));
    const names = [...deleted, ...Object.keys(current)];
    const isSize = names.some(
      (name: string) => (current[name] || base[name]).total === undefined
    );
    const header = isSize
      ? SizeLimit.SIZE_RESULTS_HEADER
      : SizeLimit.TIME_RESULTS_HEADER;
    const fields = names.map((name: string) => {
      const baseResult = base[name] || EmptyResult;
      const currentResult = current[name] || EmptyResult;

      if (isSize) {
        return this.formatSizeResult(name, baseResult, currentResult);
      }
      return this.formatTimeResult(name, baseResult, currentResult);
    });

    return [header, ...fields];
  }

  // Makes one table for each group. The group is the part of the name before
  // the first " / ". Names without a group go in one table without a title.
  formatTables(
    base: Results,
    current: Results
  ): Array<{ title: string; rows: Array<Array<string>> }> {
    const groups = new Map<string, { base: Results; current: Results }>();

    const add = (side: "base" | "current", results: Results) => {
      for (const [fullName, result] of Object.entries(results)) {
        const index = fullName.indexOf(GROUP_SEPARATOR);
        const title = index === -1 ? "" : fullName.slice(0, index);
        const name =
          index === -1
            ? fullName
            : fullName.slice(index + GROUP_SEPARATOR.length);

        if (!groups.has(title)) groups.set(title, { base: {}, current: {} });
        groups.get(title)[side][name] = { ...result, name };
      }
    };

    // The current results go first, so that they set the order of the tables.
    add("current", current);
    add("base", base);

    return [...groups].map(([title, group]) => ({
      title,
      rows: this.formatResults(group.base, group.current)
    }));
  }
}
export default SizeLimit;
