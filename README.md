# Artifact Name Check

Validate proposed **flat** artifact filenames before a build, export or benchmark writes them. Use an inventory of the names your application actually plans to write, not the raw input paths. A basename-only fix can still let two inputs in different folders overwrite the same output; this also reports duplicate names.

```json
[
  {"source":"fixture-a","name":"transcript.shimmer.trace.json"},
  {"source":"fixture-b","name":"transcript.shimmer.trace.json"}
]
```

```sh
node check.mjs windows names.json
node --test check.test.mjs
```

The Windows policy rejects separators, common disallowed characters, standard device names and trailing periods/spaces, and compares without case. POSIX uses a case-sensitive policy and allows the literal backslash. Both reject blank names and ASCII control characters. This does not model every filesystem's Unicode normalization, path length, or volume settings, and does not create or rewrite output files. Exit 0: clear; 1: findings; 2: invalid input. Use stable fixture labels rather than real user paths when the inventory or logs might be shared.

## Reproduced case

[LibreChat #21460](https://github.com/LibreChat-AI/LibreChat/issues/21460): the reported path expression works for POSIX input but embeds the full drive path with native Windows input. The smoke reproduced that expression with a synthetic filename on Windows, confirmed the generated name was rejected by the filesystem, and confirmed the basename version could create a test file. It did not run the full FADE benchmark.
