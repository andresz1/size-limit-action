import { exec } from "@actions/exec";
import { detect } from 'package-manager-detector/detect'

import process from 'process';
import path from 'path';

/**
 * Parameters for execSizeLimit method
 */
interface ExecSizeLimitParams {
  branch?: string;
  skipInstall?: boolean;
  skipBuild?: boolean;
  buildScript?: string;
  cleanScript?: string;
  windowsVerbatimArguments?: boolean;
  directory?: string;
  script?: string;
  packageManager?: string;
}

class Term {
  /**
   * Autodetects and gets the current package manager for the current directory, either yarn, pnpm, bun,
   * or npm. Default is `npm`.
   *
   * @param directory The current directory
   * @returns The detected package manager in use, one of `yarn`, `pnpm`, `npm`, `bun`
   */
  async getPackageManager(directory?: string) {
    return (await detect({
      cwd: path.resolve(process.cwd(), directory),
      stopDir: path.resolve(process.cwd())
    }))?.name || "npm";
  }

  async execSizeLimit(
    {
      branch,
      skipInstall,
      skipBuild,
      buildScript,
      cleanScript,
      windowsVerbatimArguments,
      directory,
      script,
      packageManager
    }: ExecSizeLimitParams
  ): Promise<{ status: number; output: string }> {

    const manager = packageManager || await this.getPackageManager(directory);
    let output = "";

    if (branch) {
      try {
        await exec(`git fetch origin ${branch} --depth=1`);
      } catch (error) {
        console.log("Fetch failed", error.message);
      }

      await exec(`git checkout -f ${branch}`);
    }

    if (!skipInstall) {
      await exec(`${manager} install`, [], {
        cwd: directory
      });
    }

    if (!skipBuild) {
      const script = buildScript || "build";
      await exec(`${manager} run ${script}`, [], {
        cwd: directory
      });
    }

    const status = await exec(script, [], {
      windowsVerbatimArguments,
      ignoreReturnCode: true,
      listeners: {
        stdout: (data: Buffer) => {
          output += data.toString();
        }
      },
      cwd: directory
    });

    if (cleanScript) {
      await exec(`${manager} run ${cleanScript}`, [], {
        cwd: directory
      });
    }

    return {
      status,
      output
    };
  }
}

export default Term;
