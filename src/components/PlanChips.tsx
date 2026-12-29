import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { findCity } from '@/data/network';
import { formatRupees } from '@/engine/prosCons';
import type { Interest, Month } from '@/engine/types';
import { t } from '@/i18n';
import { AREAS, BUDGETS, DAYS, HOTELS, LIKES, likesText, withValue } from '@/lib/plan';
import type { Plan } from '@/lib/plan';
import { countText, MAX_TRAVELLERS, MONTH_NAMES, peopleText } from '@/lib/trip';

import { Button } from './Button';
import { Chip, ChoiceChip, Chips } from './Chip';
import { areaIcon, HOTEL_ICONS, seasonOf } from './drawings';
import { KindIcon } from './KindIcon';
import { Options } from './Options';
import { Sheet } from './Sheet';

export const START_QUESTION = 'Where are you now?';

/** Every answer as a small button, and the page follows each change at once. */
export function PlanChips(props: {
  plan: Plan;
  onChange: (part: Partial<Plan>) => void;
  /** The page has another way to change what the person likes. */
  hideLikes?: boolean;
}) {
  const { plan, onChange, hideLikes = false } = props;
  return (
    <Chips>
      <DaysChip selected={plan.days} onSelect={(days) => onChange({ days })} />
      <ChoiceChip
        title="How much can each person spend?"
        icon="wallet"
        columns={2}
        options={withValue(BUDGETS[plan.area ?? 'both'], plan.budget).map((value) => ({
          value,
          name: formatRupees(value),
        }))}
        selected={plan.budget}
        onSelect={(budget) => onChange({ budget })}
      />
      <MonthChip selected={plan.month} onSelect={(month) => onChange({ month })} />
      {!hideLikes && <LikesChip selected={plan.likes} onSelect={(likes) => onChange({ likes })} />}
      <PeopleChip selected={plan.travellers} onSelect={(travellers) => onChange({ travellers })} />
      <ChoiceChip
        title="What kind of hotel?"
        icon="hotel"
        options={HOTELS.map((hotel) => ({ ...hotel, icon: HOTEL_ICONS[hotel.value] }))}
        selected={plan.hotel}
        onSelect={(hotel) => onChange({ hotel })}
      />
      <ChoiceChip
        title="India or another country?"
        icon="globe"
        options={AREAS.map((area) => ({ ...area, icon: areaIcon(area.value) }))}
        selected={plan.area}
        onSelect={(area) => onChange({ area })}
      />
      <FromChip city={plan.from} />
    </Chips>
  );
}

interface Props<T> {
  selected: T;
  onSelect: (value: T) => void;
}

export const DaysChip = ({ selected, onSelect }: Props<number>) => (
  <ChoiceChip
    title="How many days?"
    icon="calendar"
    columns={4}
    options={withValue(DAYS, selected).map((value) => ({
      value,
      name: String(value),
      inSentence: countText(value, 'day'),
    }))}
    selected={selected}
    onSelect={onSelect}
  />
);

const months = MONTH_NAMES.map((name, index) => ({
  value: (index + 1) as Month,
  name: name.slice(0, 3),
  fullName: name,
  inSentence: name,
}));

export const MonthChip = ({ selected, onSelect }: Props<Month>) => (
  <ChoiceChip
    title="Which month?"
    icon={seasonOf(selected).icon}
    columns={4}
    options={months}
    selected={selected}
    onSelect={onSelect}
  />
);

export const PeopleChip = ({ selected, onSelect }: Props<number>) => (
  <ChoiceChip
    title="How many people?"
    icon={selected > 1 ? 'users' : 'user'}
    columns={3}
    options={Array.from({ length: MAX_TRAVELLERS }, (_, index) => ({
      value: index + 1,
      name: String(index + 1),
      inSentence: peopleText(index + 1),
    }))}
    selected={selected}
    onSelect={onSelect}
  />
);

/** There are thousands of cities, so they have a page of their own. It changes useStart. */
export const FromChip = ({ city }: { city: string }) => (
  <Chip
    title={START_QUESTION}
    icon="pin"
    text={t('From {place}', { place: t(findCity(city)?.name ?? '') })}
    onPress={() => router.push({ pathname: '/place', params: { change: 1 } })}
  />
);

function LikesChip({ selected, onSelect }: Props<readonly Interest[]>) {
  const [open, setOpen] = useState(false);
  const title = 'What do you like?';
  const toggle = (like: Interest) =>
    onSelect(
      LIKES.map(({ value }) => value).filter(
        (value) => selected.includes(value) !== (value === like),
      ),
    );
  return (
    <>
      <Chip
        title={title}
        icon="heart"
        text={likesText(selected) || 'anything'}
        onPress={() => setOpen(true)}
      />
      <Sheet open={open} title={title} onClose={() => setOpen(false)}>
        <Options
          label={title}
          many
          columns={2}
          options={LIKES.map(({ value, name }) => ({
            value,
            name,
            icon: <KindIcon kind={value} size={28} />,
          }))}
          selected={selected}
          onSelect={toggle}
        />
        <View style={styles.done}>
          <Button label="Done" onPress={() => setOpen(false)} />
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({ done: { marginTop: 20 } });
