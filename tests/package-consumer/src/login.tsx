import * as React from "react";
import { Button, Input, SingleSelect as Select, type SelectProps } from "@tendaui/react";
import "@tendaui/react/es/style/index.css";

interface LanguageOption {
  value: string;
  label: string;
}

const languages: LanguageOption[] = [{ value: "zh-CN", label: "简体中文" }];
const change: SelectProps<LanguageOption>["onChange"] = (_, context) => {
  context.selectedOptions.forEach((option) => option.label.toUpperCase());
};

// 登录页使用独立声明的回调，组件必须保留 options 中的业务类型。
export const login = (
  <form>
    <Input type="password" />
    <Select options={languages} onChange={change} ref={React.createRef<HTMLDivElement>()} />
    <Button theme="primary" type="submit">
      登录
    </Button>
  </form>
);

export const inferred = (
  <Select
    options={languages}
    onChange={(_, { selectedOptions }) => {
      selectedOptions[0].label.toUpperCase();
      // @ts-expect-error 非业务字段不能退化为 any
      void selectedOptions[0].missing;
    }}
  />
);
