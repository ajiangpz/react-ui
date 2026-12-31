## TendaUI React
This is a react ui component
### 固定单选

语言选择器等始终只选一项的场景可以使用 `SingleSelect`。通过别名导入，已有的 `<Select>`、`Select.Option` 和 `Select.OptionGroup` 写法可以保持不变。

```tsx
import { SingleSelect as Select } from "@tendaui/react";
import "@tendaui/react/es/style/index.css";

export function LanguagePicker() {
  return <Select defaultValue="zh" options={[{ label: "简体中文", value: "zh" }, { label: "English", value: "en" }]} />;
}
```

也可从 `@tendaui/react/single-select` 默认导入。单选入口不依赖标签输入框和复选框样式。需要多选或运行时切换模式时，请继续使用 `Select`。给完整入口传入 `multiple={false}` 仍会保留多选依赖。
