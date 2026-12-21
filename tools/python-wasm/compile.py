"""Container-only build script for CodeTree's two statically linked CPython runtimes.
Run with the pinned Emscripten SDK through build.ps1, not in the host worktree.
"""
import concurrent.futures
import os
from pathlib import Path as P
import shutil
import subprocess
import tarfile
import zipfile

print("Building native bootstrap Python", flush=True)
os.chdir("/tmp")
with tarfile.open("/in/Python-3.13.18.tar.xz") as tar:
    tar.extractall()
with zipfile.ZipFile("/in/sqlite-amalgamation-3550000.zip") as z:
    z.extractall()
b = P("/tmp/build")
b.mkdir(exist_ok=True)
with open("/out/native.log", "w") as log:
    for cmd in (
        ["../Python-3.13.18/configure", "--without-ensurepip", "--disable-test-modules"],
        ["make", "-j10", "python"],
    ):
        subprocess.run(cmd, cwd=b, stdout=log, stderr=log, check=True)


cpy = P("/tmp/Python-3.13.18")
if not P("zlib-1.3.2").is_dir():
    with tarfile.open("/in/zlib-1.3.2.tar.gz") as z:
        z.extractall()
host = subprocess.check_output([cpy / "config.guess"], text=True).strip()


def build(threaded):
    name = "pthread" if threaded else "python"
    print("Building " + name, flush=True)
    d = P("/tmp") / name
    d.mkdir(exist_ok=True)
    env = dict(os.environ, EMCC_CORES="5", SOURCE_DATE_EPOCH="1735689600")
    flags = ["-pthread"] if threaded else []

    def run(cmd):
        print(">", " ".join(map(str, cmd)), flush=True, file=log)
        subprocess.run(cmd, cwd=d, stdout=log, stderr=log, check=True, env=env)

    def lib(name, files, opts):
        if (d / ("lib" + name + ".a")).exists():
            return
        run(["emcc", "-O2", "-c", *files, *opts, *flags])
        run(["emar", "rcs", "lib" + name + ".a", *[P(f).stem + ".o" for f in files]])

    with (P("/out") / (name + ".log")).open("w") as log:
        z = P("/tmp/zlib-1.3.2")
        sq = P("/tmp/sqlite-amalgamation-3550000")
        lib("z", sorted(z.glob("*.c")), ["-I" + str(z), "-DHAVE_UNISTD_H"])
        lib(
            "sqlite3",
            [sq / "sqlite3.c"],
            [
                "-DSQLITE_OMIT_LOAD_EXTENSION",
                "-DSQLITE_THREADSAFE=1",
                "-DSQLITE_TEMP_STORE=3",
                "-DSQLITE_DISABLE_LFS",
            ],
        )
        env.update(
            CONFIG_SITE=str(cpy / "Tools/wasm/config.site-wasm32-emscripten"),
            CFLAGS=" ".join(["-O2", "-g0", *flags]),
            LDFLAGS=" ".join(["-L" + str(d), *flags]),
            ZLIB_CFLAGS="-I" + str(z),
            ZLIB_LIBS="-L" + str(d) + " -lz",
            BZIP2_CFLAGS="-I/no-bz2",
            BZIP2_LIBS="-lbz2",
            LIBSQLITE3_CFLAGS="-I" + str(sq),
            LIBSQLITE3_LIBS="-L" + str(d) + " -lsqlite3",
        )
        if not (d / "Makefile").exists():
            run(
                [
                    "emconfigure",
                    cpy / "configure",
                    "-C",
                    "--build=" + host,
                    "--host=wasm32-unknown-emscripten",
                    "--with-emscripten-target=browser",
                    "--with-build-python=/tmp/build/python",
                    "--without-ensurepip",
                    "--disable-test-modules",
                    "--disable-wasm-dynamic-linking",
                    "--enable-wasm-pthreads" if threaded else "--disable-wasm-pthreads",
                ]
            )
        # The configure probe may accept bzip2 flags even without the library.
        setup = d / "Modules/Setup.stdlib"
        text = setup.read_text()
        if "\n_bz2 " in text:
            setup.write_text(text.replace("\n_bz2 ", "\n#_bz2 "))
        run(["emmake", "make", "-j5", "libpython3.13.a", "Programs/python.o"])
        run(
            [
                "emcc",
                "-O2",
                "-g0",
                "Programs/python.o",
                "libpython3.13.a",
                "libsqlite3.a",
                "libz.a",
                *sorted((d / "Modules").rglob("*.a")),
                "-lm",
                "-o",
                name + ".js",
                "-sMODULARIZE=1",
                "-sEXPORT_NAME=makePython",
                "-sENVIRONMENT=worker",
                "-sWASM_BIGINT",
                "-sFORCE_FILESYSTEM",
                "-sEXPORTED_RUNTIME_METHODS=FS,callMain,ENV",
                "-sEXIT_RUNTIME=1",
                "-sINVOKE_RUN=0",
                "-sDYNAMIC_EXECUTION=0",
                "-sINITIAL_MEMORY=33554432",
                "-sMAXIMUM_MEMORY=268435456",
                "-sSTACK_SIZE=2097152",
                "-sALLOW_MEMORY_GROWTH",
                "-sFILESYSTEM=1",
                *flags,
                *(
                    [
                        "-sPTHREAD_POOL_SIZE=4",
                        "-sPTHREAD_POOL_SIZE_STRICT=2",
                        "-sDEFAULT_PTHREAD_STACK_SIZE=2097152",
                    ]
                    if threaded
                    else []
                ),
            ]
        )
        for f in d.glob(name + "*.*"):
            if f.suffix in (".js", ".wasm"):
                shutil.copyfile(f, "/out/" + f.name)


with concurrent.futures.ThreadPoolExecutor(2) as pool:
    list(pool.map(build, [False, True]))
