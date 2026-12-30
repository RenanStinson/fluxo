import { test } from "node:test";
import assert from "node:assert/strict";
import { readOfx } from "../lib/personal/ofx-input.ts";
import { maxBytes, previewInput } from "../lib/personal/csv-input.ts";
import { batchContent, defaultChoice, reviewTotals } from "../lib/personal/csv-review.ts";

const owner = "bc000000-0000-4000-8000-000000000001";
const second = "bc000000-0000-4000-8000-000000000002";
const line = (id, date, amount, name) => `<STMTTRN><TRNTYPE>OTHER</TRNTYPE><DTPOSTED>${date}</DTPOSTED>
  <TRNAMT>${amount}</TRNAMT><FITID>${id}</FITID><MEMO>${name}</MEMO></STMTTRN>`;
const rent = line("00097", "20261231235959.000[-3:BRT]", "-1250.09", "Aluguel &amp; luz");
const pay = line("00098", "20270101", "+100,01", "Salário");
function bank(rows = rent + pay) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<?OFX OFXHEADER="200" VERSION="220"?>
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>BRL</CURDEF>
<BANKACCTFROM><BANKID>0001</BANKID><ACCTID>privada</ACCTID><ACCTTYPE>CHECKING</ACCTTYPE></BANKACCTFROM>
<BANKTRANLIST><DTSTART>20261201</DTSTART><DTEND>20270131</DTEND>${rows}</BANKTRANLIST>
</STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
}
const bytes = text => new TextEncoder().encode(text);
const parse = (text, account = owner) => readOfx(bytes(text), account);

test("OFX 2 preserva o dia local do banco, natureza pelo sinal, acentos, entidades e centavos", async () => {
  const rows = await parse(bank());
  assert.deepEqual(rows.map(({ date, description, direction, cents }) => [date, description, direction, cents]), [
    ["2026-12-31", "Aluguel & luz", "expense", 125009], ["2027-01-01", "Salário", "income", 10001],
  ]);
  assert.ok(previewInput.safeParse({ owner, rows }).success);
  assert.doesNotMatch(JSON.stringify(rows), /privada|00097"|BANKID|FITID/);
});

test("OFX 1 Windows-1252 com folhas abertas e NAME em vez de MEMO", async () => {
  const sgml = "OFXHEADER:100\r\nDATA:OFXSGML\r\nVERSION:102\r\nENCODING:USASCII\r\nCHARSET:1252\r\n\r\n" +
    bank(pay).slice(bank().indexOf("<OFX>")).replaceAll("MEMO", "NAME")
      .replace(/<\/(CURDEF|ACCTID|BANKID|ACCTTYPE|DTSTART|DTEND|TRNTYPE|DTPOSTED|TRNAMT|FITID|NAME)>/g, "\r\n");
  const [item] = await readOfx(Buffer.from(sgml, "latin1"), owner);
  assert.equal(item.description, "Salário");
  assert.equal(item.ofxKey, (await parse(bank(pay)))[0].ofxKey);
});

test("a identidade bancária acompanha a conta e independe da ordem e da descrição", async () => {
  const rows = await parse(bank());
  assert.equal(batchContent(rows), batchContent(await parse(bank(pay + rent).replace("Aluguel", "Moradia"))));
  for (const [file, user] of [[bank(), second], [bank().replace("privada", "outra"), owner],
    [bank().replace("0001</BANKID>", "0002</BANKID>"), owner]]) {
    assert.notEqual((await parse(file, user))[0].ofxKey, rows[0].ofxKey);
  }
  const existing = { ...rows[0], matches: [], alreadyImported: true };
  assert.equal(defaultChoice(existing), "skip");
  assert.equal(reviewTotals([existing], ["new"]), null);
  assert.equal(reviewTotals([existing], ["skip"]).added, 0);
  assert.equal(reviewTotals([existing], ["skip"]).newBalance, 0);
  for (const injected of [[rows[0], rows[0]], [rows[0], { ...rows[1], ofxKey: undefined }],
    [{ ...rows[0], ofxKey: "privada" }], [{ ...rows[0], date: "2026-12" }]]) {
    assert.equal(previewInput.safeParse({ owner, rows: injected }).success, false);
  }
});

test("rejeita todo o arquivo em caso de erro, mesmo no último registro", async () => {
  for (const invalid of ["", "Data;Valor", bank().slice(0,-6), bank().replace("BRL", "USD"), bank(rent + rent),
    bank().replace("VERSION=\"220\"", "VERSION=\"300\""),
    bank().replace("<STMTRS>", "<STATUS><CODE>2000</CODE></STATUS><STMTRS>"),
    bank().replace("<STMTRS>", "<STMTRS><BANKTRANLISTP/>"),
    bank().replace("00098", ""), bank().replace("privada",""), bank().replace("20270101", "20270229"),
    bank().replace("20270101", "20270101271200"), bank().replace("100,01", "-0.00"),
    bank().replace("100,01", "1.005"), bank().replace("100,01", "1,222.55"),
    bank().replace("100,01", "20000000.00"), bank().replace("<MEMO>", "<CORRECTFITID>antigo</CORRECTFITID><MEMO>"),
    bank().replace("<OFX>", "<!DOCTYPE OFX><OFX>"), bank().replace("</OFX>", "</OFX><OFX></OFX>"),
    bank(rent.repeat(301)), bank(""), bank().replace("</MEMO>", "")]) {
    await assert.rejects(parse(invalid));
  }
  await assert.rejects(readOfx(new Uint8Array(maxBytes + 1), owner), /512/);
});
