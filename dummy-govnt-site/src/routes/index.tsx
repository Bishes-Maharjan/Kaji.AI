import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "मूल्य अभिवृद्धि कर विवरण" },
      { name: "description", content: "VAT return entry form (Nepali)" },
    ],
  }),
  component: VatForm,
});

type Row = {
  no: string;
  label: string;
  karobar?: boolean;
  kharidCredit?: boolean;
  bikriDebit?: boolean;
};

const section1: Row[] = [
  { no: "१.१.", label: "कर लाग्ने बिक्री / Taxable Sales", karobar: true, bikriDebit: true },
  { no: "१.२.", label: "निकासी / Exports", karobar: true },
  { no: "१.३.", label: "छुट बिक्री / Exempt Sales", karobar: true },
];

const section2: Row[] = [
  { no: "२.१.", label: "कर लाग्ने खरीद / Taxable Purchases", karobar: true, kharidCredit: true },
  { no: "२.२.", label: "कर लाग्ने पैठारी / Taxable Imports", karobar: true, kharidCredit: true },
  { no: "२.३.", label: "छुट खरीद / Exempt Purchases", karobar: true },
  { no: "२.४.", label: "छुट पैठारी / Exempt Imports", karobar: true },
];

function NumInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-400 bg-white px-2 py-1 text-right text-sm outline-none focus:border-blue-500"
    />
  );
}

function VatForm() {
  const navigate = useNavigate();
  const [vals, setVals] = useState<Record<string, string>>({});

  const set = (k: string) => (v: string) =>
    setVals((p) => ({ ...p, [k]: v }));

  const num = (k: string) => Number(vals[k] || 0);

  const totalCredit = useMemo(
    () => num("2.1_c") + num("2.2_c") + num("3.1_c"),
    [vals],
  );
  const totalDebit = useMemo(() => num("1.1_d") + num("3.1_d"), [vals]);
  const debitMinusCredit = totalDebit - totalCredit;
  const prevCredit = num("6");
  const payable = debitMinusCredit - prevCredit;

  const hasAny = Object.values(vals).some((v) => v && v.trim() !== "");

  const renderRow = (r: Row) => (
    <tr key={r.no} className="bg-[#fff4d6]">
      <td className="border border-amber-300 px-3 py-1.5 text-sm">
        {r.no} {r.label}
      </td>
      <td className="border border-amber-300 p-1">
        {r.karobar && (
          <NumInput
            value={vals[`${r.no.replace(/\.$/, "")}_k`] ?? ""}
            onChange={set(`${r.no.replace(/\.$/, "")}_k`)}
          />
        )}
      </td>
      <td className="border border-amber-300 p-1">
        {r.kharidCredit && (
          <NumInput
            value={vals[`${r.no.replace(/\.$/, "")}_c`] ?? ""}
            onChange={set(`${r.no.replace(/\.$/, "")}_c`)}
          />
        )}
      </td>
      <td className="border border-amber-300 p-1">
        {r.bikriDebit && (
          <NumInput
            value={vals[`${r.no.replace(/\.$/, "")}_d`] ?? ""}
            onChange={set(`${r.no.replace(/\.$/, "")}_d`)}
          />
        )}
      </td>
    </tr>
  );

  const sectionHeader = (text: string) => (
    <tr className="bg-[#ffe9a8]">
      <td
        colSpan={4}
        className="border border-amber-300 px-3 py-1.5 text-sm font-medium"
      >
        {text}
      </td>
    </tr>
  );

  return (
    <div className="min-h-screen bg-white p-6">
      <div className="mx-auto max-w-6xl">
        <p className="mb-3 px-2 text-[13px] leading-relaxed text-gray-800">
          यदि यस अवधिमा कारोबार नगरेको भए तलको महलमा शुन्य राखेर विवरणमा
          हस्ताक्षर गर्नुहोस्। रु १ भन्दा घटि भएमा पैसालाई रु. १ मा मिलान गरि
          विवरण भर्नुहोला।
          <br />
          <span className="italic text-gray-600">
            If no transactions occurred in this period, enter zero in the
            fields below and sign the return. Amounts under Rs. 1 should be
            rounded to Rs. 1.
          </span>
        </p>

        <table className="w-full border-collapse bg-[#fff4d6]">
          <thead>
            <tr className="bg-[#ffe9a8]">
              <th className="w-[35%] border border-amber-300 px-3 py-2"></th>
              <th className="border border-amber-300 px-3 py-2 text-sm font-medium">
                कारोबार मूल्य
                <div className="text-xs font-normal italic text-gray-600">
                  Transaction Value
                </div>
              </th>
              <th className="border border-amber-300 px-3 py-2 text-sm font-medium">
                खरिदमा तिरेको कर क्रेडिट
                <div className="text-xs font-normal italic text-gray-600">
                  Tax Credit on Purchases
                </div>
              </th>
              <th className="border border-amber-300 px-3 py-2 text-sm font-medium">
                बिक्रिमा तिरेको कर डेबिट
                <div className="text-xs font-normal italic text-gray-600">
                  Tax Debit on Sales
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {sectionHeader("१. बिक्री / 1. Sales")}
            {section1.map(renderRow)}
            {sectionHeader("२. खरिद पैठारी / 2. Purchases & Imports")}
            {section2.map(renderRow)}
            {sectionHeader("३. अन्य / 3. Other")}
            <tr className="bg-[#fff4d6]">
              <td className="border border-amber-300 px-3 py-1.5 text-sm">
                ३.१. अन्य थपघट / Other Adjustments
              </td>
              <td className="border border-amber-300 p-1"></td>
              <td className="border border-amber-300 p-1">
                <NumInput value={vals["3.1_c"] ?? ""} onChange={set("3.1_c")} />
              </td>
              <td className="border border-amber-300 p-1">
                <NumInput value={vals["3.1_d"] ?? ""} onChange={set("3.1_d")} />
              </td>
            </tr>
            <tr className="bg-[#ffe9a8]">
              <td className="border border-amber-300 px-3 py-1.5 text-sm font-medium">
                ४.जम्मा / 4. Total
              </td>
              <td className="border border-amber-300 p-1"></td>
              <td className="border border-amber-300 p-1">
                <input
                  readOnly
                  value={hasAny ? totalCredit : ""}
                  className="w-full border border-gray-400 bg-white px-2 py-1 text-right text-sm"
                />
              </td>
              <td className="border border-amber-300 p-1">
                <input
                  readOnly
                  value={hasAny ? totalDebit : ""}
                  className="w-full border border-gray-400 bg-white px-2 py-1 text-right text-sm"
                />
              </td>
            </tr>
          </tbody>
        </table>

        <table className="mt-0 w-full border-collapse bg-[#eef2f7]">
          <tbody>
            {[
              { label: "५. डेबिट-क्रेडिट (+ वा -) / Debit − Credit", value: hasAny ? debitMinusCredit : "" },
              {
                label: "६. गत महिनाको मिलान गर्न बाँकी क्रेडिट / Credit carried from previous month",
                value: vals["6"] ?? "",
                editable: true,
                key: "6",
              },
              { label: "७. तिर्नु पर्ने कर रू.(५-६) (+ वा -) / Tax Payable (5−6)", value: hasAny ? payable : "" },
              {
                label: "८. कर फिर्ता माग गरिएको रकम / Refund Amount Requested",
                value: vals["8"] ?? "",
                editable: true,
                key: "8",
              },
              { label: "९. कर फिर्ता माग गरेको आधार / Basis for Refund Claim", value: "" },
            ].map((r, i) => (
              <tr key={i}>
                <td className="w-[65%] border border-gray-300 px-3 py-2 text-sm">
                  {r.label}
                </td>
                <td className="border border-gray-300 p-1">
                  {r.editable ? (
                    <NumInput
                      value={String(r.value)}
                      onChange={set(r.key!)}
                    />
                  ) : (
                    <input
                      readOnly
                      value={r.value as any}
                      className="w-full border border-gray-400 bg-white px-2 py-1 text-right text-sm"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <button
            onClick={() => navigate({ to: "/transactions" })}
            className="rounded bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Proceed / अगाडि बढ्नुहोस्
          </button>
        </div>
      </div>
    </div>
  );
}
