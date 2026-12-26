import assert from "node:assert/strict";
import {createRequire} from "node:module";
const op=createRequire(import.meta.url)("../assets/js/minha-proxiti-operacao.js");
const now="2026-12-25T12:00:00Z";
// Créditos: 4 do ciclo + 1 acumulado = teto 5; expirado não conta.
let s=op.creditBalance([
 {quantity:4,expires_at:"2027-01-24T00:00:00Z"},
 {quantity:1,expires_at:"2026-12-30T00:00:00Z"},
 {quantity:3,expires_at:"2026-12-01T00:00:00Z"}],now);
assert.equal(s.balance,5);assert.equal(s.warn,true);assert.equal(s.expiringSoon,1);
assert.equal(op.nextCycleGrant(0),4);
assert.equal(op.nextCycleGrant(3),5);
assert.equal(op.nextCycleGrant(5),5);
assert.equal(op.consumeCredit([{quantity:2}],now).balance,1);
assert.equal(op.consumeCredit([],now).ok,false);
// Avisos derivados de dados reais do portal.
const notes=op.deriveNotifications({
 tickets:[{id:"t1",reference:7,status:"waiting_customer"}],
 quotes:[{id:"q1",reference:3,status:"issued",ticket_id:"t1"}]});
assert.equal(notes.length,2);
assert.match(notes[0].title,/aguarda você/);
assert.match(notes[1].title,/aguardando sua decisão/);
// Aceite registrado imutável.
const rec=op.acceptanceRecord(
 {status:"accepted",reference:3,total_cents:89900,accepted_at:now},
 {display_name:"Cliente Teste"});
assert.equal(rec.totalCents,89900);assert.equal(rec.immutable,true);
assert.equal(op.acceptanceRecord({status:"issued"},{}),null);
// Exclusão só com confirmação forte e alvo válido.
assert.equal(op.deletionConfirmed("EXCLUIR","conta"),true);
assert.equal(op.deletionConfirmed("excluir","chamado"),true);
assert.equal(op.deletionConfirmed("sim","conta"),false);
assert.equal(op.deletionConfirmed("EXCLUIR","perfil"),false);
// Planos em linguagem leiga e extrato simples.
assert.equal(op.PLANS.length,3);
assert.deepEqual(op.PLANS.map(p=>p.id),["diagnostico","essencial","organizacao"]);
assert.match(op.PLANS[0].price,/149/);assert.match(op.PLANS[1].price,/399/);assert.match(op.PLANS[2].price,/899/);
for(const plan of op.PLANS){assert.ok(plan.included.length);assert.ok(plan.excluded.length);assert.ok(plan.next_step);assert.ok(plan.deadline);assert.ok(plan.how_to_use);}
assert.equal(op.subscriptionLabel(null),"Sem plano mensal ativo");
assert.equal(op.subscriptionLabel({status:"ativa",cancel_at_period_end:true}),
 "Essencial ativo até o fim do ciclo");
assert.equal(op.subscriptionLabel({status:"pausada"}),"Essencial pausado");
const line=op.statementLine({kind:"uso-remoto-simples",quantity:-1,
 created_at:now,description:"1 crédito usado"});
assert.equal(line.sign,"-1");assert.match(line.label,/crédito usado/);
console.log("minha-proxiti-operacao: ok");
