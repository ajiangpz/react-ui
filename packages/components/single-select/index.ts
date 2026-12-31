import React from "react";
import { createSelect, type SelectProps, type SelectStatics } from "../select/createSelect";
import type { SelectOption } from "../select/type";
import {
  useSelectInput,
  useSelectInputProps,
  type SelectInputProps,
  type SelectInputRef
} from "../select-input/useSelectInput";
import "./style/index.js";

export type SingleSelectProps<T extends SelectOption = SelectOption> = SelectProps<T> & {
  multiple?: false;
  selectInputProps?: SelectInputProps & { multiple?: false };
};

export interface SingleSelectComponent extends SelectStatics {
  <T extends SelectOption = SelectOption>(
    props: SingleSelectProps<T> & React.RefAttributes<HTMLDivElement>
  ): React.ReactElement | null;
  displayName?: string;
}

const SingleInput = React.forwardRef<SelectInputRef, SelectInputProps>((originalProps, ref) => {
  // JavaScript 调用方也不能通过 selectInputProps 覆盖单选模式。
  const props = useSelectInputProps({ ...originalProps, multiple: false });
  return useSelectInput(props, ref);
});
SingleInput.displayName = "SingleSelectInput";

export const SingleSelect: SingleSelectComponent = createSelect(SingleInput);
SingleSelect.displayName = "SingleSelect";

export default SingleSelect;
