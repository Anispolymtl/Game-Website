import { Component, Input } from '@angular/core';
import { EMPTY_LOG } from '@common/constants';
import { Log } from '@common/interfaces';

@Component({
    selector: 'app-error-log',
    imports: [],
    templateUrl: './error-log.component.html',
    styleUrl: './error-log.component.scss',
})
export class ErrorLogComponent {
    @Input() log: Log = EMPTY_LOG;
}
