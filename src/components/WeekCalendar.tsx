import { useLayoutEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import type { Settings, Task } from "../types";
import { addDays, getDayInfo, parseDate, weekStart } from "../lib/calendar";
import { tasksForDate } from "../lib/tasks";
import "./calendar-review.css";

interface WeekCalendarProps {
  start: string;
  tasks: Task[];
  settings: Settings;
  today: string;
  toolbar: ReactNode;
  onTaskClick: (task: Task) => void;
  onTaskToggle: (task: Task) => void;
  onDayClick: (date: string) => void;
}

const names = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const priorities = { high: "高优先级", medium: "中优先级", low: "低优先级" };

export function WeekCalendar({ start, tasks, settings, today, toolbar, onTaskClick, onTaskToggle, onDayClick }: WeekCalendarProps) {
  const monday = weekStart(start);
  const viewport = useRef<HTMLDivElement>(null);
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    return {
      date,
      name: names[index],
      day: parseDate(date),
      info: getDayInfo(date, settings),
      tasks: tasksForDate(tasks, date),
    };
  }), [monday, settings, tasks]);

  useLayoutEffect(() => {
    const calendar = viewport.current;
    if (!calendar) return;
    const current = calendar.querySelector<HTMLElement>(".wb-week-today");
    calendar.scrollTop = 0;
    calendar.scrollLeft = current ? Math.max(0, current.offsetLeft + current.offsetWidth - calendar.clientWidth) : 0;
  }, [monday, today]);

  return (
    <section className="card wb-week-calendar" data-testid="week-calendar" aria-label="周日历">
      <div className="wb-week-heading">{toolbar}</div>
      <div ref={viewport} className="wb-week-scroll" tabIndex={0} role="region" aria-label="七天日历，可用键盘左右滚动查看">
        <div className="wb-week-grid">
          {days.map(({ date, day, name, info, tasks }) => {
            const completed = tasks.filter((task) => task.done).length;
            return (
              <div key={date} className={`wb-week-column${date === today ? " wb-week-today" : ""}`}>
                <button
                  type="button"
                  className="wb-week-day-heading"
                  title={`${date} ${info.reason}，点击添加待办`}
                  aria-label={`${date} ${name}，${info.reason}，添加待办`}
                  aria-current={date === today ? "date" : undefined}
                  onClick={() => onDayClick(date)}
                >
                  <span className="wb-weekday-name">
                    {date === today ? <span className="wb-week-today-label">今天</span> : name}
                    <span className={`work-badge ${info.isWorkday ? "work" : "rest"}`}>{info.isWorkday ? "班" : "休"}</span>
                  </span>
                  <time className="wb-weekday-date" dateTime={date}>{day.getMonth() + 1}<small>/</small>{day.getDate()}</time>
                  <span className="wb-weekday-lunar">{info.holiday || info.lunar}</span>
                  <Plus className="wb-weekday-add" size={14} aria-hidden="true" />
                </button>
                <div className="wb-week-task-list">
                  {tasks.map((task) => {
                    const progress = task.done ? "已完成" : "未完成";
                    const timing = task.time || "全天";
                    return (
                      <div key={task.id} className={`wb-week-task wb-week-priority-${task.priority}${task.done ? " wb-week-task-done" : ""}`}>
                        <input
                          className="wb-week-task-checkbox"
                          type="checkbox"
                          checked={task.done}
                          aria-label={`${task.done ? "取消完成" : "完成"} ${date} ${task.title}`}
                          onChange={() => onTaskToggle(task)}
                        />
                        <button
                          type="button"
                          className="wb-week-task-edit"
                          title={`${task.title}\n${timing} · ${priorities[task.priority]} · ${progress}`}
                          aria-label={`${date} ${timing}，${task.title}，${priorities[task.priority]}，${progress}，查看或编辑`}
                          onClick={() => onTaskClick(task)}
                        >
                          <span className="wb-week-task-time">{timing}</span>
                          {task.done ? <s className="wb-week-task-title">{task.title}</s> : <span className="wb-week-task-title">{task.title}</span>}
                        </button>
                      </div>
                    );
                  })}
                </div>
                {tasks.length > 0 && <div className="wb-week-day-total">{completed} / {tasks.length} 已完成</div>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="calendar-foot wb-week-foot">
        <span>{settings.lastSaturdayWork ? "月末周六上班 · 官方假期优先休息" : "按官方调休和个人设置安排"}</span>
      </div>
      {!days.every(({ info }) => info.knownYear) && <p className="notice">本周包含尚未内置官方调休表的年份。请核对当年的假期安排。</p>}
    </section>
  );
}
