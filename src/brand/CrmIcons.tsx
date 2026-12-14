import sprite from "./material-symbols.svg?url";

type IconProps = { size?: number; className?: string; filled?: boolean };

function symbol(name: string, filledName = name) {
  return function MaterialSymbol({ size = 20, className, filled }: IconProps) {
    return (
      <svg width={size} height={size} className={className} aria-hidden="true" focusable="false" fill="currentColor">
        <use href={`${sprite}#${filled ? filledName : name}`} />
      </svg>
    );
  };
}

export const Add = symbol("add");
export const AddComment = symbol("add_comment");
export const ArrowDownward = symbol("arrow_downward");
export const ArrowForward = symbol("arrow_forward");
export const ArrowUpward = symbol("arrow_upward");
export const CalendarMonth = symbol("calendar_month");
export const CalendarToday = symbol("calendar_today", "calendar_today_fill1");
export const Chat = symbol("chat");
export const Check = symbol("check");
export const Close = symbol("close");
export const CloseFullscreen = symbol("close_fullscreen");
export const Dashboard = symbol("dashboard", "dashboard_fill1");
export const DirectionsCar = symbol("directions_car", "directions_car_fill1");
export const Download = symbol("download");
export const ExpandMore = symbol("expand_more");
export const GarageHome = symbol("garage_home");
export const Group = symbol("group", "group_fill1");
export const Help = symbol("help");
export const KeyboardCommandKey = symbol("keyboard_command_key");
export const Lock = symbol("lock");
export const Logout = symbol("logout");
export const Menu = symbol("menu");
export const MoreHoriz = symbol("more_horiz");
export const NorthEast = symbol("north_east");
export const Notifications = symbol("notifications");
export const OpenInFull = symbol("open_in_full");
export const Person = symbol("person");
export const RadioButtonUnchecked = symbol("radio_button_unchecked");
export const Schedule = symbol("schedule");
export const Search = symbol("search");
export const Send = symbol("send");
export const Speed = symbol("speed");
export const Store = symbol("store");
export const TableView = symbol("table_view", "table_view_fill1");
export const TaskAlt = symbol("task_alt");
export const Upload = symbol("upload");
export const VerifiedUser = symbol("verified_user");
