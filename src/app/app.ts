
import { Component, OnInit, inject } from '@angular/core';
import {
  RouterOutlet,
  Router,
  NavigationEnd,
  ActivatedRoute
} from '@angular/router';
import { Title } from '@angular/platform-browser';
import { filter } from 'rxjs/operators';
import { ToastComponent } from './shared/components/toast/toast';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class AppComponent implements OnInit {

  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private title = inject(Title);

  ngOnInit(): void {

    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd)
      )
      .subscribe(() => {

        let route: ActivatedRoute = this.router.routerState.root;

        let pageTitle = '';

        while (route.firstChild) {
          route = route.firstChild;

          if (route.snapshot.data['title']) {
            pageTitle = route.snapshot.data['title'];
          }
        }

        if (!pageTitle) {
          pageTitle = 'Accueil';
        }

        this.title.setTitle(`${pageTitle} | SOGUIAM`);

      });
  }
}
