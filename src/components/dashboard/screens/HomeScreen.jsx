"use client";

import { Hello } from "../home/Hello";
import { KindWords } from "../home/KindWords";
import { MonthRing } from "../home/MonthRing";
import { NextSession } from "../home/NextSession";
import { ThisWeek } from "../home/ThisWeek";
import { TodayList } from "../home/TodayList";
import { Week } from "../home/Week";

export function HomeScreen() {
  return (
    <div className="today">
      <Hello />
      <div className="todaycols">
        <div>
          <Week />
          <NextSession />
          <TodayList />
        </div>
        <div>
          <MonthRing />
          <ThisWeek />
          <KindWords />
        </div>
      </div>
    </div>
  );
}
