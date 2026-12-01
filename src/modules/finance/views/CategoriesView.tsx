import { useState } from "react";
import { Card, Tabs } from "../../../components/ui";
import { useUid } from "../../../core/auth";
import type { TxType } from "../../../schema";
import { addCategory, updateCategory } from "../actions";
import { CATEGORY_COLORS } from "../defaults";
import { useCategories } from "../hooks";
import { CATEGORY_ICONS, CategoryIcon, DEFAULT_ICON } from "../categoryIcons";

export function CategoriesView() {
  const uid = useUid();
  const [type, setType] = useState<TxType>("expense");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(DEFAULT_ICON);
  const { data, loading, fromCache } = useCategories();
  // 等默认类别建立/同步完成后才允许新增，避免排序和初始化冲突
  const ready = !loading && (data.length > 0 || !fromCache);
  const list = data.filter((c) => c.type === type);

  function add() {
    if (!name.trim()) return;
    const maxOrder = Math.max(-1, ...list.map((c) => c.order));
    addCategory(uid, {
      name: name.trim(),
      icon,
      type,
      color: CATEGORY_COLORS[list.length % CATEGORY_COLORS.length],
      order: maxOrder + 1,
      archived: false,
    });
    setName("");
  }

  function move(i: number, dir: -1 | 1) {
    const a = list[i];
    const b = list[i + dir];
    if (!a || !b) return;
    updateCategory(uid, a.id, { order: b.order });
    updateCategory(uid, b.id, {
      order: a.order === b.order ? a.order + dir : a.order,
    });
  }

  return (
    <>
      <Tabs
        label="类型"
        value={type}
        onChange={setType}
        options={[
          { value: "expense", label: "支出类别" },
          { value: "income", label: "收入类别" },
        ]}
      />
      <Card title="新增类别">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <div className="icon-picker" role="radiogroup" aria-label="图标">
            {Object.entries(CATEGORY_ICONS).map(([key, { label }]) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={icon === key}
                aria-label={label}
                title={label}
                className={icon === key ? "icon-pick active" : "icon-pick"}
                onClick={() => setIcon(key)}
              >
                <CategoryIcon icon={key} size={22} />
              </button>
            ))}
          </div>
          <div className="row gap">
            <input
              className="input grow"
              placeholder="类别名称"
              aria-label="类别名称"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button className="btn btn-primary" type="submit" disabled={!ready}>
              新增
            </button>
          </div>
        </form>
      </Card>
      <Card>
        <ul className="list">
          {list.map((c, i) => (
            <li
              key={c.id}
              className="list-item"
              style={{ opacity: c.archived ? 0.5 : 1 }}
            >
              <input
                type="color"
                value={c.color}
                aria-label="颜色"
                onChange={(e) =>
                  updateCategory(uid, c.id, { color: e.target.value })
                }
                style={{ width: 28, height: 28, border: 0, background: "none" }}
              />
              <CategoryIcon icon={c.icon} color={c.color} />
              <input
                className="input grow"
                defaultValue={c.name}
                aria-label="名称"
                onBlur={(e) =>
                  e.target.value.trim() &&
                  e.target.value !== c.name &&
                  updateCategory(uid, c.id, { name: e.target.value.trim() })
                }
              />
              <button
                className="btn-icon"
                aria-label="上移"
                onClick={() => move(i, -1)}
              >
                ↑
              </button>
              <button
                className="btn-icon"
                aria-label="下移"
                onClick={() => move(i, 1)}
              >
                ↓
              </button>
              <button
                className="btn btn-sm"
                onClick={() =>
                  updateCategory(uid, c.id, { archived: !c.archived })
                }
              >
                {c.archived ? "恢复" : "隐藏"}
              </button>
            </li>
          ))}
        </ul>
        <p className="small muted">
          隐藏的类别不会出现在记账选项里，但旧记录仍会显示。
        </p>
      </Card>
    </>
  );
}
