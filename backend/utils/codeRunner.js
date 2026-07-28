import { spawn } from "child_process";
import { promises as fs } from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";

const EXECUTION_TIMEOUT_MS = 5000;

// Same comparison convention as the client-side browser grader
// (frontend/src/utils/runInBrowser.js: checkOutputMatch) - trim the whole
// output, compare only the last non-empty line, trimmed. Kept identical so
// JS/TS (browser-graded) and Python/Java (server-graded) scores are judged
// by the same rule.
const checkOutputMatch = (actualOutput, expectedOutput) => {
  const actualLines = (actualOutput || "").trim().split("\n");
  const lastLine = actualLines[actualLines.length - 1]?.trim() || "";
  return lastLine === (expectedOutput || "").trim();
};

const runProcess = (command, args, { cwd, input }) =>
  new Promise((resolve) => {
    let child;
    try {
      child = spawn(command, args, { cwd });
    } catch (err) {
      resolve({ stdout: "", stderr: err.message, timedOut: false, exitCode: null });
      return;
    }

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, EXECUTION_TIMEOUT_MS);

    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ stdout, stderr: err.message, timedOut: false, exitCode: null });
    });

    child.on("close", (exitCode) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, timedOut, exitCode });
    });

    child.stdin.write(input || "");
    child.stdin.end();
  });

// Runs `code` against every test case for the given language, on the host
// process. NOTE: this executes untrusted student code directly via
// child_process with no OS-level sandboxing (no Docker/container isolation)
// - a pre-existing limitation of this codebase, not introduced here. A
// per-request timeout and a unique temp directory are the only safeguards.
export const runAgainstTestCases = async (language, code, testCases = []) => {
  if (!testCases.length) {
    return { passed: 0, total: 0 };
  }

  const workDir = path.join(os.tmpdir(), `exam-run-${crypto.randomUUID()}`);
  await fs.mkdir(workDir, { recursive: true });

  try {
    let passed = 0;

    if (language === "python") {
      await fs.writeFile(path.join(workDir, "script.py"), code);

      for (const testCase of testCases) {
        const { stdout, timedOut } = await runProcess("python", ["script.py"], {
          cwd: workDir,
          input: testCase.input,
        });
        if (!timedOut && checkOutputMatch(stdout, testCase.expectedOutput)) {
          passed += 1;
        }
      }
    } else if (language === "java") {
      await fs.writeFile(path.join(workDir, "Main.java"), code);

      const compile = await runProcess("javac", ["Main.java"], { cwd: workDir, input: "" });
      if (compile.exitCode !== 0) {
        return { passed: 0, total: testCases.length };
      }

      for (const testCase of testCases) {
        const { stdout, timedOut } = await runProcess("java", ["-cp", workDir, "Main"], {
          cwd: workDir,
          input: testCase.input,
        });
        if (!timedOut && checkOutputMatch(stdout, testCase.expectedOutput)) {
          passed += 1;
        }
      }
    } else {
      // Unsupported language for server-side grading (e.g. cpp, which has
      // no UI option or execution route today) - leave ungraded.
      return { passed: 0, total: testCases.length };
    }

    return { passed, total: testCases.length };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
};

// Single, input-only execution used by the freeform "Run Code" preview
// button (not grading). Mirrors the old server.js exec() calls but with a
// unique temp dir (no shared-filename race between concurrent students) and
// an enforced timeout (no hang on an infinite loop).
export const runOnce = async (language, code, input = "") => {
  const workDir = path.join(os.tmpdir(), `exam-run-${crypto.randomUUID()}`);
  await fs.mkdir(workDir, { recursive: true });

  try {
    if (language === "python") {
      await fs.writeFile(path.join(workDir, "script.py"), code);
      return await runProcess("python", ["script.py"], { cwd: workDir, input });
    }
    if (language === "javascript") {
      await fs.writeFile(path.join(workDir, "script.js"), code);
      return await runProcess("node", ["script.js"], { cwd: workDir, input });
    }
    if (language === "java") {
      await fs.writeFile(path.join(workDir, "Main.java"), code);
      const compile = await runProcess("javac", ["Main.java"], { cwd: workDir, input: "" });
      if (compile.exitCode !== 0) {
        return compile;
      }
      return await runProcess("java", ["-cp", workDir, "Main"], { cwd: workDir, input });
    }
    return { stdout: "", stderr: `Unsupported language: ${language}`, timedOut: false, exitCode: 1 };
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
};
