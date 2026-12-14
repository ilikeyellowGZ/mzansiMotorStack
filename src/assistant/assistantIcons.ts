import { ArrowDown, ArrowUp, Maximize2, MessageCircle, Minimize2, RotateCcw, Send, UserRound, X } from "lucide-react";
import { matchPath } from "react-router-dom";
import * as Crm from "../brand/CrmIcons";

const publicIcons = { ArrowDown, ArrowUp, Maximize2, MessageCircle, Minimize2, RotateCcw, Send, UserRound, X };
const workspaceIcons = {
  ArrowDown: Crm.ArrowDownward,
  ArrowUp: Crm.ArrowUpward,
  Maximize2: Crm.OpenInFull,
  MessageCircle: Crm.Chat,
  Minimize2: Crm.CloseFullscreen,
  RotateCcw: Crm.AddComment,
  Send: Crm.Send,
  UserRound: Crm.Person,
  X: Crm.Close,
};

export function assistantIcons(pathname: string) {
  return matchPath("/app/*", pathname) || matchPath("/demo/*", pathname) ? workspaceIcons : publicIcons;
}
