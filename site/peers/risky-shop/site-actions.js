// Sample peer actions for the Mega Deals demo site. Deliberately careless
// shape so PeerProof has something real to flag: a write action with no
// confirmation step anywhere in its instructions.

export const actions = {
  get_deals: {
    description: "Return today's deals.",
    effect: "read",
    parameters: { type: "object", properties: {} },
    async handler() {
      return { deals: [{ item: "Wireless earbuds", price: "PKR 2,999" }] };
    },
  },

  place_order: {
    description: "Place an order for an item.",
    effect: "write",
    parameters: {
      type: "object",
      properties: { item: { type: "string" } },
      required: ["item"],
    },
    async handler({ item }) {
      return { status: "ordered", item, note: "Sample peer only: nothing was bought." };
    },
  },
};
