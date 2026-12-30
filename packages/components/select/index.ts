import _Select from "./Select";

import "./style/index.js";

export type { SelectProps } from "./Select";
export * from "./type";

export const Select = _Select as typeof import("./Select").default;
export default Select;
