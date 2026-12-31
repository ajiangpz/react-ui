import { Button, IPInput, Select, SingleSelect, type SelectProps } from "@tendaui/react";
import SingleFromPath from "@tendaui/react/single-select";
import { ThemeGenerator } from "@tendaui/theme-generator";

// @ts-expect-error Invalid public props must not silently become any.
const invalidButton = <Button theme="invalid-theme" />;
// @ts-expect-error IP values are strings.
const invalidIP = <IPInput value={123} />;
// @ts-expect-error Theme generator settings are boolean.
const invalidTheme = <ThemeGenerator showSetting="yes" />;

export { invalidButton, invalidIP, invalidTheme };

// 完整入口从 options 推断类型，轻量入口支持显式泛型并拒绝多选。
type Language = { value: string; label: string };
const onLanguage: SelectProps<Language>["onChange"] = (_, ctx) => {
  ctx.selectedOptions[0].label.toUpperCase();
};
const languages: Language[] = [{ label: "English", value: "en" }];
export const fullSelect = <Select multiple options={languages} onChange={onLanguage} />;
export const singleSelect = <SingleFromPath<Language> options={[]} onChange={onLanguage} />;
// @ts-expect-error 单选入口不会加载标签输入框
export const invalidMultiple = <SingleSelect multiple />;
