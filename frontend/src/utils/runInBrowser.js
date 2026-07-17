import ts from 'typescript';

const EXECUTION_TIMEOUT_MS = 5000;

// Runs untrusted JS/TS in a Web Worker (separate thread) so an infinite loop can be
// force-terminated from outside - a same-thread sandbox (e.g. an iframe) can't be
// interrupted once its JS stops yielding. `input` is exposed as a global string the
// student's code may read; the student's final console.log() line is what gets
// compared against a test case's expected output.
export const runCodeInBrowser = (code, language, input = '') => {
  return new Promise((resolve) => {
    let jsCode = code;

    if (language === 'typescript') {
      try {
        jsCode = ts.transpileModule(code, {
          compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2017 },
        }).outputText;
      } catch (err) {
        resolve({ output: '', error: `TypeScript compile error: ${err.message}` });
        return;
      }
    }

    const workerSource = `
      const __logs = [];
      const __stringify = (arg) => {
        if (typeof arg === 'string') return arg;
        try { return JSON.stringify(arg); } catch (e) { return String(arg); }
      };
      const __push = (...args) => __logs.push(args.map(__stringify).join(' '));
      self.console = { log: __push, error: __push, warn: __push, info: __push };
      self.input = ${JSON.stringify(input)};

      try {
        ${jsCode}
        postMessage({ success: true, output: __logs.join('\\n') });
      } catch (err) {
        postMessage({ success: false, output: __logs.join('\\n'), error: err && err.message ? err.message : String(err) });
      }
    `;

    let worker;
    try {
      const blob = new Blob([workerSource], { type: 'application/javascript' });
      worker = new Worker(URL.createObjectURL(blob));
    } catch (err) {
      resolve({ output: '', error: `Failed to start execution sandbox: ${err.message}` });
      return;
    }

    const timeout = setTimeout(() => {
      worker.terminate();
      resolve({ output: '', error: 'Execution timed out (possible infinite loop).' });
    }, EXECUTION_TIMEOUT_MS);

    worker.onmessage = (e) => {
      clearTimeout(timeout);
      worker.terminate();
      resolve({ output: e.data.output || '', error: e.data.error || null });
    };

    worker.onerror = (e) => {
      clearTimeout(timeout);
      worker.terminate();
      resolve({ output: '', error: e.message || 'Unknown execution error.' });
    };
  });
};

// The convention: a test case "passes" if the code's last printed line matches the
// expected output exactly (whitespace-trimmed).
export const checkOutputMatch = (actualOutput, expectedOutput) => {
  const actualLines = (actualOutput || '').trim().split('\n');
  const lastLine = actualLines[actualLines.length - 1]?.trim() || '';
  return lastLine === (expectedOutput || '').trim();
};

export const isBrowserExecutable = (language) => language === 'javascript' || language === 'typescript';
