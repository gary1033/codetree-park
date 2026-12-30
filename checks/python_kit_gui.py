from datetime import date
import sys, tkinter as tk
from pathlib import Path
from streamlit.testing.v1 import AppTest

path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'src/intensive/demos'
sys.path.insert(0,str(path))
from PE42 import Preview,advance
assert advance(498)==500
root=tk.Tk()
root.withdraw()
demo=Preview(root)
demo.start()
demo.start()
assert len(root.tk.splitlist(root.tk.call("after","info")))==1
root.after(102,root.quit)
root.mainloop()
demo.stop()
count=demo.count
assert 0<count<500 and count%5==0
root.after(110,root.quit)
root.mainloop()
assert demo.count==count
demo.start()
root.after(4200,root.quit)
root.mainloop()
assert demo.count==500 and demo.pending is None
print("Tkinter",count,demo.count,demo.message.get())
demo.close()
a=AppTest.from_file(str(path/'PE41.py')).run(timeout=10)
assert not len(a.exception),a.exception
assert a.metric[0].value=="7 小時"
a.selectbox[0].select("語法").run()
assert a.metric[0].value=="3 小時" and len(a.dataframe[-1].value)==2
a.date_input[0].set_value((date(2026,1,2),date(2026,1,2))).run()
assert a.metric[0].value=="1 小時" and len(a.dataframe[-1].value)==1
a.selectbox[0].select("資料").run()
assert a.metric[0].value=="0 小時" and len(a.info)==1
a.date_input[0].set_value((date(2026,1,3),date(2026,1,3))).run()
assert a.metric[0].value=="0 小時" and len(a.dataframe[-1].value)==1 and len(a.info)==0
print("Streamlit 7/3/1/none/zero all OK")
