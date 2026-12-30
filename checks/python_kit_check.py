# -*- coding: utf-8 -*-
"""Run an extracted kit using dedicated dev environments, no user data or windows."""
from pathlib import Path
import os, sys, subprocess, tempfile, zipfile, json
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/".envs"
engine=BASE/"lessons-env"/"Scripts"/"python.exe"
blender=BASE/"blender-env"/"Scripts"/"python.exe"
env=dict(os.environ, PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1',MPLBACKEND='Agg',PYGAME_HIDE_SUPPORT_PROMPT='1',
          SDL_VIDEODRIVER='dummy',SDL_AUDIODRIVER='dummy',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',MKL_NUM_THREADS='1',
          PIP_DISABLE_PIP_VERSION_CHECK="1",STREAMLIT_BROWSER_GATHER_USAGE_STATS='false')
def verify(path):
    print('Checking unzipped kit',path.name,flush=True)
    done=[]
    with zipfile.ZipFile(path) as z,tempfile.TemporaryDirectory(prefix="kit ") as folder:
        tmp=Path(folder)
        z.extractall(tmp)
        def run(*args,rc=0,py=engine):
            process=subprocess.run([str(py),"-B","-X","utf8",*args],cwd=tmp,env=env,timeout=165,capture_output=True,text=True,encoding='utf-8')
            assert process.returncode==rc, (args[:2],process.returncode,process.stderr[-580:],process.stdout[-280:])
            return process.stdout
        files=sorted(tmp.glob("P*.py"))
        assert len(files)==82
        for file in files:
            k=file.stem
            assert file.read_text(encoding='utf8')==(ROOT/'src/intensive/demos'/file.name).read_text(encoding='utf8')
            print(k,end=" ",flush=True)
            if k=="P09":
                run(file)
                run("-m","venv","reportkit-demo/.venv",py=sys.executable)
                e=tmp/"reportkit-demo/.venv/Scripts/python.exe"
                run("-m","pip","install","-e","reportkit-demo",py=e)
                assert "values" in run("-m","reportkit","--help",py=e)
                assert run("-m","reportkit","2","4","6",py=e).strip().endswith("12")
            elif k=="P10":
                assert json.loads(run(file,"events.tsv","--top","2","--format","json"))==[["login",2],["search",2]]
                assert run(file,"events.tsv","--top","0","--format","json").strip()=="[]"
                run(file,"events.tsv","--top","-1",rc=2)
                run(file,"dirty.tsv","--top","2",rc=1)
            elif k=="P23":
                run(file,"--test")
                assert "--input" in run(file,"--help")
            elif k=="P21-22":
                assert "測試準確率" not in run(file)
                assert "測試準確率" in run(file,"--test")
            elif k=="PE05":
                run(file)
                assert "Found 1 error" in run("-m","mypy","--strict",file,rc=1)
                revised=tmp/"repair_PE05.py"
                revised.write_text(file.read_text(encoding='utf8').replace("emit(BytesIO()","emit(StringIO()"),encoding='utf-8')
                run("-m","mypy","--strict",revised)
            elif k in ["PE06","PE07"]:
                assert "passed" in run("-m","pytest","-q",file)
            elif k=="PE19":
                assert "成功抓到按鈕" in run(file,py=sys.executable)
            elif k=="PE41":
                helper=ROOT/"checks/python_kit_gui.py"
                result=run(helper, str(tmp))
                assert 'Streamlit 7/3/1/none/zero all OK' in result and 'Tkinter' in result
            elif k=="PE42":
                assert 'PE41' in done
            elif k=="PE43":
                assert "得分 2" in run(file,"--test")
                helper=ROOT/"checks/python_kit_game.py"
                assert run(helper, str(tmp)).strip().endswith("60")
            elif k=="PE45":
                assert "相同的 12 根柱子" in run(file,py=blender)
            elif k=="PE46":
                assert "Python 結果 2" in run(file,"--emit")
                assert (tmp/'codetree-build/Dockerfile').exists()
            else:
                output=run(file)
                assert output.strip(),k
            done.append(k)
            if len(done)%10==0:print(len(done),"OK",flush=True)
        print("Completed",len(done),"project programs from ZIP",flush=True)
if __name__ == '__main__':
    verify(ROOT/'docs/practice/CodeTree-python-projects.zip')
