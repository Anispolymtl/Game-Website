import { Component, Input } from '@angular/core';
import { Log } from '@common/interfaces';

@Component({
    selector: 'app-error-log',
    imports: [],
    templateUrl: './error-log.component.html',
    styleUrl: './error-log.component.scss',
})
export class ErrorLogComponent {
    @Input() log: Log;
}
