function rowActions(edit,remove,id){
 return '<div class="row-actions">'+v5Link('Edit',edit,id)+
  '<button type="button" class="trash-action" aria-label="Hapus" onclick="'+v5Action(remove,id)+'">'+glyph('Trash2')+'</button></div>';
}
function txDeleteMessage(t){
 return pickerText('Hapus transaksi ','Delete transaction ')+money(t.amount)+
  pickerText('? Perubahan saldo akan dibatalkan.','? The balance change will be reversed.');
}
function askDeleteTx(id){
 const tx=state.tx.find(t=>t.id===id);
 if(tx&&canEditTx(tx))confirmRemoval(document.activeElement,()=>deleteTransaction(tx),txDeleteMessage(tx));
}
function deleteTransaction(tx){
 req(state.tx.includes(tx)&&canEditTx(tx),'Transaksi tidak dapat diubah.');
 reverseTransactions([tx]);
}
// Validate all affected balances together before committing either side of a transfer.
function reverseTransactions(rows){
 const deltas=new Map(),removed=new Set(rows);
 for(const t of rows){
  for(const wid of new Set(t.type==='transfer'?[t.wallet,t.to]:[t.wallet])){
   deltas.set(wid,(deltas.get(wid)||0)-txDelta(t,wid));
  }
 }
 for(const [wid,delta] of deltas){
  const w=wallet(wid);
  req(w&&!w.archived,'Dompet tidak tersedia.');
  req(Number.isSafeInteger(w.balance+delta),'Nominal tidak valid.');
  req(available(wid)+delta>=0,pickerText('Saldo tidak cukup untuk membatalkan transaksi ini.','Insufficient available balance to reverse this transaction.'));
 }
 for(const [wid,delta] of deltas)wallet(wid).balance+=delta;
 state.tx=state.tx.filter(t=>!removed.has(t));
}
function walletDeleteMessage(w){
 return pickerText('Hapus dompet ','Delete wallet ')+w.name+' ('+money(w.balance)+')? '+
  pickerText('Saldo awal juga akan dihapus.','Its opening balance will also be removed.');
}
function askDeleteWallet(id){
 const w=wallet(id);
 if(w)confirmRemoval(document.activeElement,()=>deleteWallet(w),walletDeleteMessage(w));
}
function deleteWallet(w){
 const usesWallet=x=>x.wallet===w.id||x.to===w.id;
 const linked=state.tx.some(usesWallet)||locked(w.id)>0||
  [...state.debts,...state.invests,...state.savings].some(x=>usesWallet(x)||x.history?.some(usesWallet))||
  Object.values(state.ramadan.years).some(r=>r.charities?.some(usesWallet));
 req(!linked,pickerText('Dompet masih terhubung. Pindahkan atau hapus catatan terkait dulu, atau arsipkan dompet setelah saldonya kosong.','This wallet is still in use. Move or delete linked entries first, or archive it once it is empty.'));
 state.wallets=state.wallets.filter(x=>x!==w);
 for(const s of state.savings)delete s.alloc[w.id];
}
function deleteFinanceItem(group,item){
 req(!state.goals.some(g=>g.linked===item.id),pickerText('Lepaskan tautan di Target terlebih dahulu.','Unlink this item from Goals first.'));
 const tx=state.tx.filter(t=>t.related===item.id);
 if(group==='savings'){
  // Released funds become available. Keep actual spending in transaction history.
  for(const t of tx){delete t.related;delete t.kind}
 }else reverseTransactions(tx);
 state[group]=state[group].filter(x=>x!==item);
}
function financeDeleteMessage(group){
 return group==='savings'?pickerText('Hapus target dan bebaskan alokasi? Pengeluaran tetap tercatat.','Delete the goal and release its funds? Expenses will be kept.'):
  pickerText('Hapus item beserta riwayat dan batalkan perubahan saldo terkait?','Delete this item and its history and reverse related wallet changes?');
}
