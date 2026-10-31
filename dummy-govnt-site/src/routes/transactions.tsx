import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/transactions")({
  head: () => ({
    meta: [
      { title: "Transaction Details / कारोबार विवरण" },
      { name: "description", content: "VAT transaction details entry" },
    ],
  }),
  component: TransactionsPage,
});

type Txn = {
  pan: string;
  tradeName: string;
  tradeNameType: string;
  sorp: string;
  taxableAmount: string;
  exemptedAmount: string;
  remarks: string;
};

const empty: Txn = {
  pan: "",
  tradeName: "",
  tradeNameType: "",
  sorp: "",
  taxableAmount: "",
  exemptedAmount: "",
  remarks: "",
};

function TransactionsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<Txn[]>([{ ...empty }]);
  const [noTxn, setNoTxn] = useState(false);

  const update = (i: number, k: keyof Txn, v: string) =>
    setRows((p) => p.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));

  const addRow = () => setRows((p) => [...p, { ...empty }]);
  const deleteRow = (i: number) =>
    setRows((p) => (p.length === 1 ? [{ ...empty }] : p.filter((_, idx) => idx !== i)));

  return (
    <div className="min-h-screen bg-[#eaf1f8] p-4">
      <div className="mx-auto max-w-6xl border border-gray-300 bg-white">
        <div className="border-b border-gray-300 bg-gradient-to-b from-[#f5f9fd] to-[#dbe7f3] px-3 py-1.5 text-sm font-semibold text-gray-800">
          Vat Returns / मूल्य अभिवृद्धि कर विवरण
        </div>

        <div className="p-4">
          <p className="text-center text-[13px] text-gray-800">
            वार्षिक रू. ५,००,००,००० (पाँच करोड) भन्दा बढी कारोबार हुने करदाताहरुको लागि अनिवार्य
            <br />
            <span className="italic text-gray-600">
              Mandatory for taxpayers with annual transactions above Rs. 5,00,00,000 (Five Crore)
            </span>
          </p>

          <div className="mt-3">
            <span className="text-sm font-semibold">Label:</span>
            <label className="ml-4 inline-flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={noTxn}
                onChange={(e) => setNoTxn(e.target.checked)}
                className="mt-1"
              />
              <span>
                कुनै पनि व्यक्ति / संस्था संग यो अवधिमा रू एक लाख भन्दा वढीको कारोबार छैन।
                <br />
                <span className="italic text-gray-600">
                  No transactions above Rs. 1,00,000 with any person / entity in this period.
                </span>
              </span>
            </label>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" />
              Load Records From Excel / एक्सेलबाट रेकर्ड लोड गर्नुहोस्
            </label>
            <input
              type="text"
              readOnly
              className="flex-1 border border-gray-400 bg-gray-100 px-2 py-1 text-sm"
            />
            <button className="border border-gray-400 bg-gray-100 px-3 py-1 text-sm text-gray-500">
              Browse
            </button>
            <button className="border border-gray-400 bg-gray-100 px-3 py-1 text-sm text-gray-500">
              Load
            </button>
            <button className="border border-gray-400 bg-gradient-to-b from-white to-gray-200 px-3 py-1 text-sm">
              Download Sample Excel File Here
            </button>
          </div>

          <p className="mt-2 text-[13px] text-gray-800">
            कृपया एक लाख भन्दा माथिका कारोबारहरु UPLOAD गरिसकेपछि ठिक छ वा छैन चेक गर्न{" "}
            <b>Check Transactions Button</b> क्लिक गर्नुहोला।
            <br />
            <span className="italic text-gray-600">
              After uploading transactions above one lakh, click the Check Transactions Button to verify.
            </span>
          </p>

          <fieldset className="mt-4 border border-gray-400 p-2">
            <legend className="px-2 text-sm">Transaction Details / कारोबार विवरण</legend>

            <div className="flex gap-4 border border-gray-300 bg-gradient-to-b from-[#f5f9fd] to-[#dbe7f3] px-3 py-1.5 text-sm">
              <button onClick={addRow} className="text-blue-700 hover:underline">
                Add / थप्नुहोस्
              </button>
              <button className="text-gray-700 hover:underline">Show All / सबै देखाउनुहोस्</button>
              <button className="text-gray-700 hover:underline">
                Check Transactions / जाँच गर्नुहोस्
              </button>
              <button
                onClick={() => setRows([{ ...empty }])}
                className="text-gray-700 hover:underline"
              >
                Delete All / सबै मेटाउनुहोस्
              </button>
              <button className="text-gray-700 hover:underline">
                Export To Excel / एक्सेलमा निकाल्नुहोस्
              </button>
            </div>

            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#f0f4f8]">
                  {[
                    "SNo / क्र.सं.",
                    "PAN / प्यान",
                    "TradeName / व्यापारको नाम",
                    "TradeNameType / प्रकार",
                    "SORP",
                    "TaxableAmount / करयोग्य रकम",
                    "ExemptedAmount / छुट रकम",
                    "Remarks / कैफियत",
                    "",
                  ].map((h) => (
                    <th
                      key={h}
                      className="border border-gray-300 px-2 py-1 text-left font-medium"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td className="border border-gray-300 px-2 py-1">{i + 1}</td>
                    <td className="border border-gray-300 p-1">
                      <input
                        value={r.pan}
                        onChange={(e) => update(i, "pan", e.target.value)}
                        className="w-full border border-gray-400 px-1 py-0.5"
                      />
                    </td>
                    <td className="border border-gray-300 p-1">
                      <input
                        value={r.tradeName}
                        onChange={(e) => update(i, "tradeName", e.target.value)}
                        className="w-full border border-gray-400 px-1 py-0.5"
                      />
                    </td>
                    <td className="border border-gray-300 p-1">
                      <select
                        value={r.tradeNameType}
                        onChange={(e) => update(i, "tradeNameType", e.target.value)}
                        className="w-full border border-gray-400 px-1 py-0.5"
                      >
                        <option value=""></option>
                        <option value="Individual">Individual / व्यक्तिगत</option>
                        <option value="Firm">Firm / फर्म</option>
                        <option value="Company">Company / कम्पनी</option>
                      </select>
                    </td>
                    <td className="border border-gray-300 p-1">
                      <select
                        value={r.sorp}
                        onChange={(e) => update(i, "sorp", e.target.value)}
                        className="w-full border border-gray-400 px-1 py-0.5"
                      >
                        <option value=""></option>
                        <option value="S">S</option>
                        <option value="P">P</option>
                      </select>
                    </td>
                    <td className="border border-gray-300 p-1">
                      <input
                        value={r.taxableAmount}
                        onChange={(e) => update(i, "taxableAmount", e.target.value)}
                        className="w-full border border-gray-400 px-1 py-0.5 text-right"
                      />
                    </td>
                    <td className="border border-gray-300 p-1">
                      <input
                        value={r.exemptedAmount}
                        onChange={(e) => update(i, "exemptedAmount", e.target.value)}
                        className="w-full border border-gray-400 px-1 py-0.5 text-right"
                      />
                    </td>
                    <td className="border border-gray-300 p-1">
                      <input
                        value={r.remarks}
                        onChange={(e) => update(i, "remarks", e.target.value)}
                        className="w-full border border-gray-400 px-1 py-0.5"
                      />
                    </td>
                    <td className="border border-gray-300 px-2 py-1 text-center">
                      <button
                        onClick={() => deleteRow(i)}
                        className="text-red-600"
                        title="Delete"
                      >
                        ⊖
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </fieldset>

          <div className="mt-6 flex justify-between">
            <button
              onClick={() => navigate({ to: "/" })}
              className="rounded border border-gray-400 bg-gray-100 px-6 py-2 text-sm hover:bg-gray-200"
            >
              Back / पछाडि
            </button>
            <button
              onClick={() => navigate({ to: "/success" })}
              className="rounded bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Proceed / अगाडि बढ्नुहोस्
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
