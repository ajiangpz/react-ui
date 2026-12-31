import React from "react";
import useMultiple from "./hook/useMultiple";
import { SelectInputProps, SelectInputRef, useSelectInput, useSelectInputProps } from "./useSelectInput";

export type { SelectInputProps } from "./useSelectInput";

const SelectInput = React.forwardRef<SelectInputRef, SelectInputProps>((originalProps, ref) => {
  const props = useSelectInputProps(originalProps);
  const tags = useMultiple(props);
  return useSelectInput(props, ref, tags);
});

SelectInput.displayName = "SelectInput";

export default SelectInput;
