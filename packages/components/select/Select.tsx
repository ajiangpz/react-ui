import SelectInput from "../select-input";
import { Tag } from "../tag";
import { createSelect } from "./createSelect";

export type { SelectProps, SelectStatics, SelectComponent } from "./createSelect";

export const Select = createSelect(SelectInput, Tag);
Select.displayName = "Select";

export default Select;
