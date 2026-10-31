import { createFileRoute, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/success")({
  head: () => ({
    meta: [
      { title: "Success / सफल" },
      { name: "description", content: "VAT return submitted successfully" },
    ],
  }),
  component: SuccessPage,
});

function SuccessPage() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eaf1f8] p-6">
      <div className="w-full max-w-lg rounded-lg border border-green-300 bg-white p-8 text-center shadow">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
          ✓
        </div>
        <h1 className="text-2xl font-semibold text-gray-800">
          VAT Return Successfully Filed
        </h1>
        <p className="mt-1 text-lg text-gray-700">मूल्य अभिवृद्धि कर विवरण सफलतापूर्वक पेश गरियो</p>
        <p className="mt-4 text-sm text-gray-600">
          Your VAT return has been submitted successfully. A confirmation has been recorded.
          <br />
          <span className="italic">तपाईंको कर विवरण सफलतापूर्वक पेश भएको छ।</span>
        </p>
        <button
          onClick={() => navigate({ to: "/" })}
          className="mt-6 rounded bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          File Another Return / अर्को विवरण भर्नुहोस्
        </button>
      </div>
    </div>
  );
}
