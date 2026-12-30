import { useState, useEffect } from "react";
import { get, isUndefined } from "lodash-es";
import type { NamePath } from "../type";
import type { InternalFormInstance } from "./interface";
import { HOOK_MARK } from "./useForm";

export default function useWatch(name: NamePath, form: InternalFormInstance) {
  const [value, setValue] = useState<string>();
  // Name paths can be inline arrays. Compare their contents, not their references.
  const nameKey = JSON.stringify(name);
  const isValidForm = form && form._init;

  useEffect(() => {
    if (!isValidForm) {
      setValue(undefined);
      return;
    }

    const path: NamePath = JSON.parse(nameKey);
    const updateValue = () => {
      const allFieldsValue = form.getFieldsValue?.(true);
      // Store a snapshot so nested mutations are detected; React bails out for unchanged strings.
      setValue(JSON.stringify(get(allFieldsValue, path)));
    };

    const internalHooks = form.getInternalHooks?.(HOOK_MARK);
    const cancelRegister = internalHooks?.registerWatch(updateValue);
    updateValue();

    return cancelRegister;
  }, [form, isValidForm, nameKey]);

  return isUndefined(value) ? value : JSON.parse(value);
}
