export type CustodyModalKind =
  | "receive"
  | "allocate"
  | "return"
  | "transfer"
  | "attach"
  | "adjust"
  | null;

export type CustodyFormState = {
  personName: string;
  purpose: string;
  walletId: string;
  fromWalletId: string;
  toWalletId: string;
  custodyId: string;
  amount: string;
  movementDate: string;
  note: string;
  expenseTransactionId: string;
};

export function custodyTodayKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function emptyCustodyForm(defaultWalletId = ""): CustodyFormState {
  return {
    personName: "",
    purpose: "",
    walletId: defaultWalletId,
    fromWalletId: defaultWalletId,
    toWalletId: "",
    custodyId: "",
    amount: "",
    movementDate: custodyTodayKey(),
    note: "",
    expenseTransactionId: "",
  };
}

export function custodyModalCopyKey(kind: Exclude<CustodyModalKind, null>) {
  switch (kind) {
    case "receive":
      return { title: "custody.receiveTitle", description: "custody.receiveDesc", hint: "custody.receiveHint" };
    case "allocate":
      return { title: "custody.allocateTitle", description: "custody.allocateDesc", hint: "custody.allocateHint" };
    case "return":
      return { title: "custody.returnTitle", description: "custody.returnDesc", hint: "custody.returnHint" };
    case "transfer":
      return { title: "custody.transferTitle", description: "custody.transferDesc", hint: "custody.transferHint" };
    case "attach":
      return {
        title: "custody.attachExpenseTitle",
        description: "custody.attachExpenseDesc",
        hint: "custody.attachExpenseDesc",
      };
    case "adjust":
      return {
        title: "custody.adjustTitle",
        description: "custody.adjustDesc",
        hint: "custody.adjustDesc",
      };
  }
}
