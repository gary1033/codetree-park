const pick=$('#pick');
for (const id of ids) pick.add(new Option(id+' · '+units[id].title,id));
let stopLab;
function openLab() {
  stopLab?.();
  const u=units[pick.value];
  $('#subject').textContent=u.title;
  $('#task').textContent=u.task;
  stopLab=StudioLab.mount({u,root:$('#workbench'),draftId:'standalone.'+u.id,free:true});
}
pick.onchange=openLab;
openLab();
