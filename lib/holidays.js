import uaeHolidays from '@/data/holidays/uae.json';
import ksaHolidays from '@/data/holidays/ksa.json';

// Islamic calendar dates for 2025 (approximate - these shift by ~11 days each year)
const ISLAMIC_DATES_2025 = {
    'Ramadan Begins': new Date('2025-02-28'),
    'Eid al-Fitr': new Date('2025-03-30'),
    'Eid al-Adha': new Date('2025-06-06'),
    'Islamic New Year': new Date('2025-06-26'),
    "Prophet's Birthday": new Date('2025-09-04')
};

export function getHolidaysForMonth(year, month, region = 'UAE') {
    const holidays = region === 'UAE' ? uaeHolidays : ksaHolidays;
    const monthHolidays = [];

    holidays.forEach(holiday => {
        if (holiday.month === 'islamic') {
            // Handle Islamic calendar dates
            const islamicDate = ISLAMIC_DATES_2025[holiday.name];
            if (islamicDate &&
                islamicDate.getFullYear() === year &&
                islamicDate.getMonth() === month) {

                // Add duration days if specified
                const duration = holiday.duration || 1;
                for (let i = 0; i < duration; i++) {
                    const date = new Date(islamicDate);
                    date.setDate(date.getDate() + i);
                    monthHolidays.push({
                        ...holiday,
                        date: date.getDate(),
                        fullDate: date,
                        dayNumber: i + 1,
                        totalDays: duration
                    });
                }
            }
        } else {
            // Handle fixed Gregorian dates
            const [holidayMonth, holidayDay] = holiday.date.split('-').map(Number);
            if (holidayMonth - 1 === month) {
                const duration = holiday.duration || 1;
                for (let i = 0; i < duration; i++) {
                    monthHolidays.push({
                        ...holiday,
                        date: holidayDay + i,
                        fullDate: new Date(year, month, holidayDay + i),
                        dayNumber: i + 1,
                        totalDays: duration
                    });
                }
            }
        }
    });

    return monthHolidays;
}

export function getHolidayForDate(date, region = 'UAE') {
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();

    const holidays = getHolidaysForMonth(year, month, region);
    return holidays.find(h => h.date === day);
}

export function isHoliday(date, region = 'UAE') {
    return getHolidayForDate(date, region) !== undefined;
}

export function getContentIdeas(holiday) {
    const ideas = {
        'Ramadan Begins': [
            'Ramadan preparation tips',
            'Healthy iftar recipes',
            'Productivity during Ramadan',
            'Ramadan traditions around the world'
        ],
        'Eid al-Fitr': [
            'Eid celebration ideas',
            'Eid gift guides',
            'Eid outfit inspiration',
            'Post-Ramadan wellness tips'
        ],
        'Eid al-Adha': [
            'Eid al-Adha significance',
            'Family gathering ideas',
            'Charitable giving guide',
            'Traditional Eid recipes'
        ],
        'UAE National Day': [
            'UAE history and heritage',
            'National Day celebration ideas',
            'UAE achievements showcase',
            'Emirati culture spotlight'
        ],
        'Saudi National Day': [
            'Saudi Vision 2030 progress',
            'National Day festivities',
            'Saudi culture and traditions',
            'Kingdom achievements'
        ],
        "New Year's Day": [
            'New Year resolutions',
            'Year in review',
            'Goal setting for the new year',
            'Fresh start motivation'
        ]
    };

    return ideas[holiday.name] || [
        `${holiday.name} celebration guide`,
        `${holiday.name} traditions`,
        `How to celebrate ${holiday.name}`,
        `${holiday.name} special content`
    ];
}
