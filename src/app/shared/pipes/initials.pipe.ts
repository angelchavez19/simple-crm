import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({
  name: 'initials',
})
export class InitialsPipe implements PipeTransform {
  transform(value: string): string {
    const words = value.split(' ', 2);
    const initials = words.map((word) => {
      if (word.length > 0) return word[0];
      return '';
    });
    return initials.join('');
  }
}
