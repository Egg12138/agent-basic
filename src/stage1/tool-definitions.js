export const chatTools = [
  {
    type: "function",
    function: {
      name: "run_bash",
      description: "Run one safe Bash command inside the current workspace and return stdout/stderr.",
      parameters: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description: "Exact command string from the allow-list, for example `pwd` or `ls -1`."
          }
        },
        required: ["command"],
        additionalProperties: false
      }
    }
  },
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read a UTF-8 text file from the current workspace and return its content.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Relative path inside the current workspace, for example `README.md`."
          }
        },
        required: ["path"],
        additionalProperties: false
      }
    }
  }
];
