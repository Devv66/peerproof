// Sample peer actions for the Sunrise Clinic demo site. Fictional data,
// declared in its agent-manifest.json so PeerProof can judge the shape:
// one read action, one write action that requires visitor confirmation.

const clinic = {
  doctors: [
    { name: "Dr. Ayesha Khan", specialty: "General medicine", days: ["Mon", "Wed", "Sat"] },
    { name: "Dr. Bilal Ahmed", specialty: "Paediatrics", days: ["Tue", "Thu", "Sat"] },
  ],
  hours: "Mon-Sat 09:00-21:00, Sun closed",
  tests: [
    { name: "Blood test (CBC)", price: "PKR 800" },
    { name: "Blood sugar (fasting)", price: "PKR 400" },
  ],
};

export const actions = {
  get_clinic_state: {
    description: "Return Sunrise Clinic doctors, opening hours and test prices.",
    effect: "read",
    parameters: { type: "object", properties: {} },
    async handler() {
      return clinic;
    },
  },

  request_appointment: {
    description: "Request an appointment. The browser must show the doctor, date and time and get visitor confirmation before this runs.",
    effect: "write",
    parameters: {
      type: "object",
      properties: {
        doctor: { type: "string" },
        date: { type: "string" },
        time: { type: "string" },
      },
      required: ["doctor", "date", "time"],
    },
    async handler({ doctor, date, time }) {
      return {
        status: "requested",
        doctor,
        date,
        time,
        note: "Sample peer only: no real appointment was booked.",
      };
    },
  },
};
